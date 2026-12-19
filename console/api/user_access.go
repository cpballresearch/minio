// This file is part of MinIO Console Server
// Copyright (c) 2021 MinIO, Inc.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <http://www.gnu.org/licenses/>.

package api

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"slices"
	"sort"
	"strings"

	"github.com/go-openapi/runtime/middleware"
	"github.com/go-openapi/swag"
	"github.com/minio/console/api/operations"
	usersApi "github.com/minio/console/api/operations/users"
	"github.com/minio/console/models"
	"github.com/minio/madmin-go/v3"
)

const (
	adminPolicyName = "consoleAdmin"
	// Each sub user gets one policy of their own, generated from their bucket access
	userPolicyPrefix  = "console-user-"
	minPasswordLength = 8
)

var (
	validUserName    = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._@-]{2,63}$`)
	validGrantBucket = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]{1,61}[A-Za-z0-9]$`)
)

// userAdmin is the part of madmin.AdminClient used to manage users. Calls are made with
// the credentials of the logged in user, so MinIO itself decides who may manage users.
type userAdmin interface {
	ListUsers(ctx context.Context) (map[string]madmin.UserInfo, error)
	ListCannedPolicies(ctx context.Context) (map[string]json.RawMessage, error)
	SetUser(ctx context.Context, accessKey, secretKey string, status madmin.AccountStatus) error
	SetUserStatus(ctx context.Context, accessKey string, status madmin.AccountStatus) error
	RemoveUser(ctx context.Context, accessKey string) error
	AddCannedPolicy(ctx context.Context, policyName string, policy []byte) error
	RemoveCannedPolicy(ctx context.Context, policyName string) error
	SetPolicy(ctx context.Context, policyName, entityName string, isGroup bool) error
}

type accessStatement struct {
	Effect   string
	Action   []string
	Resource []string
}

type accessPolicy struct {
	Version   string
	Statement []accessStatement
}

func registerUsersHandlers(api *operations.ConsoleAPI) {
	api.UsersListManagedUsersHandler = usersApi.ListManagedUsersHandlerFunc(func(params usersApi.ListManagedUsersParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, usersApi.NewListManagedUsersDefault)
		}
		users, err := listManagedUsers(ctx, client)
		if err != nil {
			return usersError(ctx, err, usersApi.NewListManagedUsersDefault)
		}
		return usersApi.NewListManagedUsersOK().WithPayload(&models.ManagedUserList{Users: users})
	})
	api.UsersSaveManagedUserHandler = usersApi.SaveManagedUserHandlerFunc(func(params usersApi.SaveManagedUserParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, usersApi.NewSaveManagedUserDefault)
		}
		user, err := saveManagedUser(ctx, client, session.AccountAccessKey, params.Name, params.Body)
		if err != nil {
			return usersError(ctx, err, usersApi.NewSaveManagedUserDefault)
		}
		return usersApi.NewSaveManagedUserOK().WithPayload(user)
	})
	api.UsersDeleteManagedUserHandler = usersApi.DeleteManagedUserHandlerFunc(func(params usersApi.DeleteManagedUserParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, usersApi.NewDeleteManagedUserDefault)
		}
		if err := deleteManagedUser(ctx, client, session.AccountAccessKey, params.Name); err != nil {
			return usersError(ctx, err, usersApi.NewDeleteManagedUserDefault)
		}
		return usersApi.NewDeleteManagedUserNoContent()
	})
}

// userInputError is a mistake the person can fix, so its text is shown as is
type userInputError struct {
	code    int
	message string
}

func (e userInputError) Error() string { return e.message }

func badInput(format string, args ...any) error {
	return userInputError{http.StatusBadRequest, fmt.Sprintf(format, args...)}
}

func usersError[T interface {
	SetPayload(*models.APIError)
	middleware.Responder
}](ctx context.Context, err error, newResponse func(code int) T,
) middleware.Responder {
	coded := ErrorWithContext(ctx, err)
	if input, ok := err.(userInputError); ok {
		coded = &CodedAPIError{Code: input.code, APIError: &models.APIError{Message: input.message}}
	}
	// The server refuses to change its own users while LDAP is on
	if madmin.ToErrorResponse(err).Code == "XMinioIAMActionNotAllowed" {
		coded = &CodedAPIError{Code: http.StatusBadRequest, APIError: &models.APIError{Message: "This is not possible while LDAP sign-in is on. Manage people in LDAP instead."}}
	}
	response := newResponse(coded.Code)
	response.SetPayload(coded.APIError)
	return response
}

func userPolicyName(user string) string { return userPolicyPrefix + user }

func splitPolicies(names string) []string {
	return strings.FieldsFunc(names, func(r rune) bool { return r == ',' || r == ' ' })
}

// buildAccessPolicy turns bucket access into an IAM policy. Permanently deleting old
// versions is left to admins, so "edit" on a versioned bucket can always be undone.
func buildAccessPolicy(grants []*models.BucketGrant) ([]byte, error) {
	p := accessPolicy{Version: "2012-10-17"}
	for _, grant := range grants {
		bucketActions := []string{"s3:GetBucketLocation", "s3:GetBucketVersioning", "s3:ListBucket", "s3:ListBucketVersions"}
		objectActions := []string{"s3:GetObject", "s3:GetObjectTagging", "s3:GetObjectVersion"}
		if *grant.Access == models.BucketGrantAccessEdit {
			bucketActions = append(bucketActions, "s3:ListBucketMultipartUploads")
			objectActions = append(objectActions, "s3:AbortMultipartUpload", "s3:DeleteObject", "s3:ListMultipartUploadParts", "s3:PutObject", "s3:PutObjectTagging")
		}
		arn := "arn:aws:s3:::" + *grant.Bucket
		p.Statement = append(p.Statement,
			accessStatement{"Allow", bucketActions, []string{arn}},
			accessStatement{"Allow", objectActions, []string{arn + "/*"}})
		if *grant.Access == models.BucketGrantAccessEdit {
			// MinIO lets s3:DeleteObject remove old versions too, unless this is denied
			p.Statement = append(p.Statement, accessStatement{"Deny", []string{"s3:DeleteObjectVersion"}, []string{arn + "/*"}})
		}
	}
	return json.Marshal(p)
}

// parseAccessPolicy is the reverse of buildAccessPolicy
func parseAccessPolicy(raw []byte) ([]*models.BucketGrant, error) {
	var p accessPolicy
	if err := json.Unmarshal(raw, &p); err != nil {
		return nil, err
	}
	grants := []*models.BucketGrant{}
	for _, statement := range p.Statement {
		if statement.Effect != "Allow" {
			continue
		}
		for _, resource := range statement.Resource {
			bucket, isObjects := strings.CutSuffix(strings.TrimPrefix(resource, "arn:aws:s3:::"), "/*")
			if !isObjects {
				continue
			}
			access := models.BucketGrantAccessView
			if slices.Contains(statement.Action, "s3:PutObject") {
				access = models.BucketGrantAccessEdit
			}
			grants = append(grants, &models.BucketGrant{Bucket: swag.String(bucket), Access: swag.String(access)})
		}
	}
	sort.Slice(grants, func(i, j int) bool { return *grants[i].Bucket < *grants[j].Bucket })
	return grants, nil
}

func listManagedUsers(ctx context.Context, client userAdmin) ([]*models.ManagedUser, error) {
	infos, err := client.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	policies, err := client.ListCannedPolicies(ctx)
	if err != nil {
		return nil, err
	}
	users := []*models.ManagedUser{}
	for name, info := range infos {
		user := &models.ManagedUser{
			Name:          name,
			Role:          models.ManagedUserRoleUser,
			Enabled:       info.Status == madmin.AccountEnabled,
			Buckets:       []*models.BucketGrant{},
			OtherPolicies: []string{},
		}
		for _, policy := range splitPolicies(info.PolicyName) {
			switch policy {
			case adminPolicyName:
				user.Role = models.ManagedUserRoleAdmin
			case userPolicyName(name):
				if user.Buckets, err = parseAccessPolicy(policies[policy]); err != nil {
					return nil, fmt.Errorf("unable to read policy %s: %w", policy, err)
				}
			default:
				user.OtherPolicies = append(user.OtherPolicies, policy)
			}
		}
		users = append(users, user)
	}
	sort.Slice(users, func(i, j int) bool { return users[i].Name < users[j].Name })
	return users, nil
}

func validateManagedUser(self, name string, exists bool, req *models.SaveManagedUserRequest) error {
	switch {
	case !validUserName.MatchString(name):
		return badInput("user name needs 3 to 64 characters: letters, numbers, and . _ @ -")
	case req.Create && exists:
		return userInputError{http.StatusConflict, "a user with this name already exists"}
	case !req.Create && !exists:
		return userInputError{http.StatusNotFound, "this user no longer exists"}
	case (req.Create || req.Password != "") && len(req.Password) < minPasswordLength:
		return badInput("password needs at least %d characters", minPasswordLength)
	case name == self:
		return badInput("you cannot change your own role or access")
	}
	seen := map[string]bool{}
	for _, grant := range req.Buckets {
		if !validGrantBucket.MatchString(*grant.Bucket) || seen[*grant.Bucket] {
			return badInput("invalid or repeated bucket: %s", *grant.Bucket)
		}
		seen[*grant.Bucket] = true
	}
	return nil
}

func saveManagedUser(ctx context.Context, client userAdmin, self, name string, req *models.SaveManagedUserRequest) (*models.ManagedUser, error) {
	infos, err := client.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	info, exists := infos[name]
	if err := validateManagedUser(self, name, exists, req); err != nil {
		return nil, err
	}

	ownPolicy := userPolicyName(name)
	isAdmin := *req.Role == models.ManagedUserRoleAdmin
	hasOwnPolicy := !isAdmin && len(req.Buckets) > 0
	status := madmin.AccountDisabled
	if req.Enabled {
		status = madmin.AccountEnabled
	}

	// Policies set up outside this page are kept
	policies := []string{}
	current := splitPolicies(info.PolicyName)
	for _, policy := range current {
		if policy != adminPolicyName && policy != ownPolicy {
			policies = append(policies, policy)
		}
	}
	other := slices.Clone(policies)
	if isAdmin {
		policies = append(policies, adminPolicyName)
	}
	if hasOwnPolicy {
		policies = append(policies, ownPolicy)
		document, err := buildAccessPolicy(req.Buckets)
		if err != nil {
			return nil, err
		}
		if err := client.AddCannedPolicy(ctx, ownPolicy, document); err != nil {
			return nil, err
		}
	}

	setPolicies := func() error {
		if slices.Equal(policies, current) {
			return nil
		}
		return client.SetPolicy(ctx, strings.Join(policies, ","), name, false)
	}
	// Access changes first, so a user who is enabled again never gets their old access.
	// Only a new user must exist before access can be set.
	if !req.Create {
		err = setPolicies()
	}
	if err == nil && req.Password != "" {
		err = client.SetUser(ctx, name, req.Password, status)
	} else if err == nil && info.Status != status {
		err = client.SetUserStatus(ctx, name, status)
	}
	if err == nil && req.Create {
		err = setPolicies()
	}
	if err != nil {
		if req.Create {
			// Do not leave a half created user behind
			_ = client.RemoveUser(ctx, name)
			if hasOwnPolicy {
				_ = client.RemoveCannedPolicy(ctx, ownPolicy)
			}
		}
		return nil, err
	}
	if !hasOwnPolicy && slices.Contains(current, ownPolicy) {
		if err := client.RemoveCannedPolicy(ctx, ownPolicy); err != nil {
			return nil, err
		}
	}

	user := &models.ManagedUser{Name: name, Role: *req.Role, Enabled: req.Enabled, Buckets: []*models.BucketGrant{}, OtherPolicies: other}
	if hasOwnPolicy {
		user.Buckets = req.Buckets
	}
	return user, nil
}

func deleteManagedUser(ctx context.Context, client userAdmin, self, name string) error {
	if name == self {
		return badInput("you cannot delete your own user")
	}
	infos, err := client.ListUsers(ctx)
	if err != nil {
		return err
	}
	info, exists := infos[name]
	if !exists {
		return userInputError{http.StatusNotFound, "this user no longer exists"}
	}
	if err := client.RemoveUser(ctx, name); err != nil {
		return err
	}
	if slices.Contains(splitPolicies(info.PolicyName), userPolicyName(name)) {
		return client.RemoveCannedPolicy(ctx, userPolicyName(name))
	}
	return nil
}

// revokeBucketAccess removes a deleted bucket from every user. Otherwise a new bucket
// with the same name would be open to the old users.
func revokeBucketAccess(ctx context.Context, client userAdmin, self, bucket string) error {
	users, err := listManagedUsers(ctx, client)
	if err != nil {
		return err
	}
	for _, user := range users {
		kept := slices.DeleteFunc(slices.Clone(user.Buckets), func(g *models.BucketGrant) bool { return *g.Bucket == bucket })
		if len(kept) == len(user.Buckets) {
			continue
		}
		role := user.Role
		if _, err := saveManagedUser(ctx, client, self, user.Name, &models.SaveManagedUserRequest{Role: &role, Enabled: user.Enabled, Buckets: kept}); err != nil {
			return err
		}
	}
	return nil
}
