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
	"errors"
	"testing"

	"github.com/go-openapi/swag"
	"github.com/minio/console/models"
	"github.com/minio/madmin-go/v3"
	"github.com/stretchr/testify/assert"
)

type fakeUserAdmin struct {
	users        map[string]madmin.UserInfo
	policies     map[string]json.RawMessage
	setPolicyErr error
	calls        []string
}

func (f *fakeUserAdmin) ListUsers(context.Context) (map[string]madmin.UserInfo, error) {
	return f.users, nil
}

func (f *fakeUserAdmin) ListCannedPolicies(context.Context) (map[string]json.RawMessage, error) {
	return f.policies, nil
}

func (f *fakeUserAdmin) SetUser(_ context.Context, name, _ string, status madmin.AccountStatus) error {
	info := f.users[name]
	info.Status = status
	f.calls = append(f.calls, "status")
	f.users[name] = info
	return nil
}

func (f *fakeUserAdmin) SetUserStatus(ctx context.Context, name string, status madmin.AccountStatus) error {
	return f.SetUser(ctx, name, "", status)
}

func (f *fakeUserAdmin) RemoveUser(_ context.Context, name string) error {
	delete(f.users, name)
	return nil
}

func (f *fakeUserAdmin) AddCannedPolicy(_ context.Context, name string, policy []byte) error {
	f.policies[name] = policy
	return nil
}

func (f *fakeUserAdmin) RemoveCannedPolicy(_ context.Context, name string) error {
	delete(f.policies, name)
	return nil
}

func (f *fakeUserAdmin) SetPolicy(_ context.Context, policy, name string, _ bool) error {
	info := f.users[name]
	info.PolicyName = policy
	f.calls = append(f.calls, "policy")
	f.users[name] = info
	return f.setPolicyErr
}

func grant(bucket, access string) *models.BucketGrant {
	return &models.BucketGrant{Bucket: swag.String(bucket), Access: swag.String(access)}
}

func TestManagedUsers(t *testing.T) {
	assert := assert.New(t)
	ctx := context.Background()
	f := &fakeUserAdmin{users: map[string]madmin.UserInfo{}, policies: map[string]json.RawMessage{}}
	save := func(name string, req models.SaveManagedUserRequest, role models.ManagedUserRole) error {
		req.Role = &role
		_, err := saveManagedUser(ctx, f, "root", name, &req)
		return err
	}
	const user, admin = models.ManagedUserRoleUser, models.ManagedUserRoleAdmin

	// create with two buckets, and read the same access back
	create := models.SaveManagedUserRequest{Create: true, Password: "long-enough", Enabled: true, Buckets: []*models.BucketGrant{grant("photos", "view"), grant("docs", "edit")}}
	assert.NoError(save("asha", create, user))
	users, err := listManagedUsers(ctx, f)
	assert.NoError(err)
	assert.Equal([]*models.BucketGrant{grant("docs", "edit"), grant("photos", "view")}, users[0].Buckets)
	assert.Equal(user, users[0].Role)

	// rejected input
	assert.Error(save("asha", create, user), "duplicate name")
	assert.Error(save("no spaces", create, user))
	assert.Error(save("root", create, user), "own account")
	assert.Error(save("ravi", models.SaveManagedUserRequest{Create: true, Password: "short"}, user))
	assert.Error(save("ravi", models.SaveManagedUserRequest{Create: true, Password: "long-enough", Buckets: []*models.BucketGrant{grant("*", "view")}}, user))
	assert.NotContains(f.users, "ravi")

	// a deleted bucket is revoked, other access stays
	assert.NoError(revokeBucketAccess(ctx, f, "root", "docs"))
	users, _ = listManagedUsers(ctx, f)
	assert.Equal([]*models.BucketGrant{grant("photos", "view")}, users[0].Buckets)

	// enabling a user again with less access: the access changes before the user is enabled
	assert.NoError(save("asha", models.SaveManagedUserRequest{Buckets: []*models.BucketGrant{grant("photos", "view")}}, user))
	f.calls = nil
	assert.NoError(save("asha", models.SaveManagedUserRequest{Enabled: true}, user))
	assert.Equal([]string{"policy", "status"}, f.calls)

	// promotion keeps policies set elsewhere and drops the generated one
	info := f.users["asha"]
	info.PolicyName += ",custom"
	f.users["asha"] = info
	assert.NoError(save("asha", models.SaveManagedUserRequest{Enabled: true}, admin))
	assert.Equal("custom,consoleAdmin", f.users["asha"].PolicyName)
	assert.NotContains(f.policies, "console-user-asha")

	// a failed create leaves nothing behind
	f.setPolicyErr = errors.New("boom")
	assert.Error(save("ravi", create, user))
	assert.NotContains(f.users, "ravi")
	assert.NotContains(f.policies, "console-user-ravi")
	f.setPolicyErr = nil

	assert.Error(deleteManagedUser(ctx, f, "asha", "asha"), "own account")
	assert.NoError(deleteManagedUser(ctx, f, "root", "asha"))
	assert.Empty(f.users)
}
