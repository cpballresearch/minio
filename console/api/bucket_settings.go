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
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/go-openapi/runtime/middleware"
	"github.com/google/uuid"
	"github.com/minio/console/api/operations"
	bucketApi "github.com/minio/console/api/operations/bucket"
	"github.com/minio/console/models"
	"github.com/minio/madmin-go/v3"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/lifecycle"
	"github.com/minio/minio-go/v7/pkg/notification"
	"github.com/minio/minio-go/v7/pkg/replication"
	"github.com/minio/minio-go/v7/pkg/sse"
)

// cleanupRuleID marks the lifecycle rule that the console owns. Rules made with other tools are kept.
const cleanupRuleID = "console-cleanup"

// notificationEvents are the events the console offers
var notificationEvents = map[string]bool{
	string(notification.ObjectCreatedAll):  true,
	string(notification.ObjectRemovedAll):  true,
	string(notification.ObjectAccessedAll): true,
}

type bucketSettingsClients struct {
	s3    *minio.Client
	admin *madmin.AdminClient
}

func registerBucketSettingsHandlers(api *operations.ConsoleAPI) {
	api.BucketGetBucketSettingsHandler = bucketApi.GetBucketSettingsHandlerFunc(func(params bucketApi.GetBucketSettingsParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, nil)
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewGetBucketSettingsDefault)
		}
		return bucketApi.NewGetBucketSettingsOK().WithPayload(settings)
	})
	api.BucketSetBucketSettingsHandler = bucketApi.SetBucketSettingsHandlerFunc(func(params bucketApi.SetBucketSettingsParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, func(c bucketSettingsClients) error {
			return setBucketSettings(ctx, c, params.Name, params.Body)
		})
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewSetBucketSettingsDefault)
		}
		return bucketApi.NewSetBucketSettingsOK().WithPayload(settings)
	})
	api.BucketAddBucketNotificationHandler = bucketApi.AddBucketNotificationHandlerFunc(func(params bucketApi.AddBucketNotificationParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, func(c bucketSettingsClients) error {
			return addBucketNotification(ctx, c, params.Name, params.Body)
		})
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewAddBucketNotificationDefault)
		}
		return bucketApi.NewAddBucketNotificationOK().WithPayload(settings)
	})
	api.BucketRemoveBucketNotificationHandler = bucketApi.RemoveBucketNotificationHandlerFunc(func(params bucketApi.RemoveBucketNotificationParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, func(c bucketSettingsClients) error {
			return removeBucketNotification(ctx, c, params.Name, params.ID)
		})
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewRemoveBucketNotificationDefault)
		}
		return bucketApi.NewRemoveBucketNotificationOK().WithPayload(settings)
	})
	api.BucketAddBucketReplicationHandler = bucketApi.AddBucketReplicationHandlerFunc(func(params bucketApi.AddBucketReplicationParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, func(c bucketSettingsClients) error {
			return addBucketReplication(ctx, c, params.Name, params.Body)
		})
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewAddBucketReplicationDefault)
		}
		return bucketApi.NewAddBucketReplicationOK().WithPayload(settings)
	})
	api.BucketRemoveBucketReplicationHandler = bucketApi.RemoveBucketReplicationHandlerFunc(func(params bucketApi.RemoveBucketReplicationParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		settings, err := changeBucketSettings(ctx, session, getClientIP(params.HTTPRequest), params.Name, func(c bucketSettingsClients) error {
			return removeBucketReplication(ctx, c, params.Name, params.ID)
		})
		if err != nil {
			return usersError(ctx, explainServerError(err), bucketApi.NewRemoveBucketReplicationDefault)
		}
		return bucketApi.NewRemoveBucketReplicationOK().WithPayload(settings)
	})
}

// explainServerError shows the text of the server for a refused setting, such as a wrong address.
// Missing permission and ended sessions keep the usual handling.
func explainServerError(err error) error {
	var code, message string
	var s3Err minio.ErrorResponse
	var adminErr madmin.ErrorResponse
	switch {
	case errors.As(err, &s3Err):
		code, message = s3Err.Code, s3Err.Message
	case errors.As(err, &adminErr):
		code, message = adminErr.Code, adminErr.Message
	}
	if message == "" || strings.Contains(code, "Access") || strings.Contains(code, "Token") || strings.Contains(code, "Signature") {
		return err
	}
	return badInput("%s", message)
}

// changeBucketSettings runs the change, if any, and returns the settings the bucket has after it
func changeBucketSettings(ctx context.Context, session *models.Principal, clientIP, bucket string, change func(bucketSettingsClients) error) (*models.BucketSettings, error) {
	s3, err := newMinioClient(session, clientIP)
	if err != nil {
		return nil, err
	}
	admin, err := NewMinioAdminClient(ctx, session)
	if err != nil {
		return nil, err
	}
	clients := bucketSettingsClients{s3, admin}
	if change != nil {
		if err := change(clients); err != nil {
			return nil, err
		}
	}
	return getBucketSettings(ctx, clients, bucket)
}

// notConfigured is true for the answer of a bucket that does not have the setting yet
func notConfigured(err error) bool {
	switch minio.ToErrorResponse(err).Code {
	case "NoSuchLifecycleConfiguration", "ObjectLockConfigurationNotFoundError",
		"ServerSideEncryptionConfigurationNotFoundError", "ReplicationConfigurationNotFoundError":
		return true
	}
	return false
}

func getBucketSettings(ctx context.Context, c bucketSettingsClients, bucket string) (*models.BucketSettings, error) {
	out := &models.BucketSettings{
		Versioning: models.BucketSettingsVersioningOff,
		Encryption: models.BucketSettingsEncryptionNone,
	}

	versioning, err := c.s3.GetBucketVersioning(ctx, bucket)
	if err != nil {
		return nil, err
	}
	if versioning.Enabled() {
		out.Versioning = models.BucketSettingsVersioningOn
	} else if versioning.Suspended() {
		out.Versioning = models.BucketSettingsVersioningSuspended
	}

	lock, mode, validity, unit, err := c.s3.GetObjectLockConfig(ctx, bucket)
	if err != nil && !notConfigured(err) {
		return nil, err
	}
	out.Locking = lock == "Enabled"
	if mode != nil && validity != nil && unit != nil {
		out.RetentionMode = mode.String()
		out.RetentionDays = int64(*validity)
		if *unit == minio.Years {
			out.RetentionDays *= 365
		}
	}

	quota, err := c.admin.GetBucketQuota(ctx, bucket)
	if err != nil {
		return nil, err
	}
	out.Quota = int64(quota.Size)
	if out.Quota == 0 {
		out.Quota = int64(quota.Quota) // set by an older version
	}

	rules, err := c.s3.GetBucketLifecycle(ctx, bucket)
	if err != nil && !notConfigured(err) {
		return nil, err
	}
	if rules != nil {
		for _, rule := range rules.Rules {
			if rule.ID != cleanupRuleID {
				out.OtherCleanupRules++
				continue
			}
			out.CleanupDays = int64(rule.Expiration.Days)
			out.CleanupOldVersionsDays = int64(rule.NoncurrentVersionExpiration.NoncurrentDays)
		}
	}

	encryption, err := c.s3.GetBucketEncryption(ctx, bucket)
	if err != nil && !notConfigured(err) {
		return nil, err
	}
	if encryption != nil && len(encryption.Rules) > 0 {
		out.Encryption = models.BucketSettingsEncryptionSSEDashS3
		if encryption.Rules[0].Apply.SSEAlgorithm == "aws:kms" {
			out.Encryption = models.BucketSettingsEncryptionSSEDashKMS
			out.EncryptionKey = encryption.Rules[0].Apply.KmsMasterKeyID
		}
	}
	if kms, err := c.admin.KMSStatus(ctx); err == nil { // an error means that no key system is set up
		out.EncryptionReady = true
		if out.EncryptionKey == "" {
			out.EncryptionKey = kms.DefaultKeyID
		}
	}

	info, err := c.admin.ServerInfo(ctx)
	if err != nil {
		return nil, err
	}
	out.NotificationTargets = info.SQSARN
	events, err := c.s3.GetBucketNotification(ctx, bucket)
	if err != nil {
		return nil, err
	}
	for _, queue := range events.QueueConfigs {
		out.Notifications = append(out.Notifications, notificationModel(queue))
	}

	copies, err := c.s3.GetBucketReplication(ctx, bucket)
	if err != nil && !notConfigured(err) {
		return nil, err
	}
	if len(copies.Rules) > 0 {
		targets, err := c.admin.ListRemoteTargets(ctx, bucket, string(madmin.ReplicationService))
		if err != nil {
			return nil, err
		}
		for _, rule := range copies.Rules {
			item := &models.BucketReplicationRule{
				ID:      rule.ID,
				Enabled: rule.Status == replication.Enabled,
				Prefix:  rule.Prefix(),
				Deletes: rule.DeleteMarkerReplication.Status == replication.Enabled,
			}
			for _, target := range targets {
				if target.Arn == rule.Destination.Bucket {
					item.Endpoint = target.URL().String()
					item.Bucket = target.TargetBucket
				}
			}
			out.Replication = append(out.Replication, item)
		}
	}
	return out, nil
}

func setBucketSettings(ctx context.Context, c bucketSettingsClients, bucket string, in *models.SetBucketSettingsRequest) error {
	number := func(value *int64) int64 {
		if value == nil {
			return 0
		}
		return *value
	}
	switch *in.Section {
	case models.SetBucketSettingsRequestSectionVersioning:
		if in.Versioning {
			return c.s3.EnableVersioning(ctx, bucket)
		}
		return c.s3.SuspendVersioning(ctx, bucket)

	case models.SetBucketSettingsRequestSectionRetention:
		days := uint(number(in.RetentionDays))
		mode := in.RetentionMode
		if mode == "" && days == 0 {
			return c.s3.SetObjectLockConfig(ctx, bucket, nil, nil, nil)
		}
		if mode == "" || days == 0 {
			return badInput("Choose a lock type and a number of days.")
		}
		retention, unit := minio.RetentionMode(mode), minio.Days
		return c.s3.SetObjectLockConfig(ctx, bucket, &retention, &days, &unit)

	case models.SetBucketSettingsRequestSectionQuota:
		quota := &madmin.BucketQuota{}
		if size := uint64(number(in.Quota)); size > 0 {
			quota.Size, quota.Quota, quota.Type = size, size, madmin.HardQuota
		}
		return c.admin.SetBucketQuota(ctx, bucket, quota)

	case models.SetBucketSettingsRequestSectionCleanup:
		rules, err := c.s3.GetBucketLifecycle(ctx, bucket)
		if err != nil && !notConfigured(err) {
			return err
		}
		return c.s3.SetBucketLifecycle(ctx, bucket, withCleanupRule(rules, number(in.CleanupDays), number(in.CleanupOldVersionsDays)))

	case models.SetBucketSettingsRequestSectionEncryption:
		switch in.Encryption {
		case models.SetBucketSettingsRequestEncryptionSSEDashS3:
			return c.s3.SetBucketEncryption(ctx, bucket, sse.NewConfigurationSSES3())
		case models.SetBucketSettingsRequestEncryptionSSEDashKMS:
			if strings.TrimSpace(in.EncryptionKey) == "" {
				return badInput("Enter the name of the key.")
			}
			return c.s3.SetBucketEncryption(ctx, bucket, sse.NewConfigurationSSEKMS(strings.TrimSpace(in.EncryptionKey)))
		case models.SetBucketSettingsRequestEncryptionNone:
			return c.s3.RemoveBucketEncryption(ctx, bucket)
		}
	}
	return badInput("This setting is not complete.")
}

// withCleanupRule replaces the rule of the console and keeps all other rules. 0 days means never.
func withCleanupRule(current *lifecycle.Configuration, days, oldVersionsDays int64) *lifecycle.Configuration {
	next := lifecycle.NewConfiguration()
	if current != nil {
		for _, rule := range current.Rules {
			if rule.ID != cleanupRuleID {
				next.Rules = append(next.Rules, rule)
			}
		}
	}
	if days > 0 || oldVersionsDays > 0 {
		next.Rules = append(next.Rules, lifecycle.Rule{
			ID:                          cleanupRuleID,
			Status:                      "Enabled",
			Expiration:                  lifecycle.Expiration{Days: lifecycle.ExpirationDays(days)},
			NoncurrentVersionExpiration: lifecycle.NoncurrentVersionExpiration{NoncurrentDays: lifecycle.ExpirationDays(oldVersionsDays)},
		})
	}
	return next
}

func notificationModel(queue notification.QueueConfig) *models.BucketNotification {
	out := &models.BucketNotification{Target: queue.Queue}
	for _, event := range queue.Events {
		out.Events = append(out.Events, string(event))
	}
	if queue.Filter != nil {
		for _, rule := range queue.Filter.S3Key.FilterRules {
			switch strings.ToLower(rule.Name) {
			case "prefix":
				out.Prefix = rule.Value
			case "suffix":
				out.Suffix = rule.Value
			}
		}
	}
	// Entries made with other tools often have no ID, so the ID comes from the content
	sum := sha256.Sum256([]byte(fmt.Sprintf("%q", []any{out.Target, out.Events, out.Prefix, out.Suffix})))
	out.ID = hex.EncodeToString(sum[:8])
	return out
}

func addBucketNotification(ctx context.Context, c bucketSettingsClients, bucket string, in *models.BucketNotification) error {
	arn, err := notification.NewArnFromString(in.Target)
	if err != nil {
		return badInput("Choose which app to tell.")
	}
	if len(in.Events) == 0 {
		return badInput("Choose at least one event.")
	}
	added := notification.NewConfig(arn)
	for _, event := range in.Events {
		if !notificationEvents[event] {
			return badInput("The event %q is not supported.", event)
		}
		added.AddEvents(notification.EventType(event))
	}
	if in.Prefix != "" {
		added.AddFilterPrefix(in.Prefix)
	}
	if in.Suffix != "" {
		added.AddFilterSuffix(in.Suffix)
	}
	current, err := c.s3.GetBucketNotification(ctx, bucket)
	if err != nil {
		return err
	}
	if !current.AddQueue(added) {
		return badInput("This overlaps with a notification that already exists.")
	}
	return c.s3.SetBucketNotification(ctx, bucket, current)
}

func removeBucketNotification(ctx context.Context, c bucketSettingsClients, bucket, id string) error {
	current, err := c.s3.GetBucketNotification(ctx, bucket)
	if err != nil {
		return err
	}
	kept := []notification.QueueConfig{}
	for _, queue := range current.QueueConfigs {
		if notificationModel(queue).ID != id {
			kept = append(kept, queue)
		}
	}
	if len(kept) == len(current.QueueConfigs) {
		return badInput("This notification no longer exists. Open the page again.")
	}
	current.QueueConfigs = kept
	return c.s3.SetBucketNotification(ctx, bucket, current)
}

// parseServerURL accepts only the address of a server, because any path would be ignored
func parseServerURL(raw string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || strings.Trim(u.Path, "/") != "" || u.User != nil || u.RawQuery != "" {
		return nil, badInput("Enter the server address like https://backup.example.com:9000")
	}
	return u, nil
}

func addBucketReplication(ctx context.Context, c bucketSettingsClients, bucket string, in *models.AddBucketReplicationRequest) error {
	server, err := parseServerURL(*in.URL)
	if err != nil {
		return err
	}
	rules, err := c.s3.GetBucketReplication(ctx, bucket)
	if err != nil && !notConfigured(err) {
		return err
	}
	priority := 1
	for _, rule := range rules.Rules {
		priority = max(priority, rule.Priority+1)
	}
	arn, err := c.admin.SetRemoteTarget(ctx, bucket, &madmin.BucketTarget{
		SourceBucket:        bucket,
		Endpoint:            server.Host,
		Secure:              server.Scheme == "https",
		Credentials:         &madmin.Credentials{AccessKey: *in.AccessKey, SecretKey: *in.SecretKey},
		TargetBucket:        *in.Bucket,
		Type:                madmin.ReplicationService,
		API:                 "s3v4",
		Path:                "auto",
		HealthCheckDuration: 60 * time.Second,
	})
	if err != nil {
		return err
	}
	onOff := func(on bool) string {
		if on {
			return "enable"
		}
		return "disable"
	}
	err = rules.AddRule(replication.Options{
		ID:                      uuid.NewString(),
		Prefix:                  in.Prefix,
		RuleStatus:              "enable",
		Priority:                fmt.Sprint(priority),
		DestBucket:              arn,
		ReplicateDeleteMarkers:  onOff(in.Deletes),
		ReplicateDeletes:        onOff(in.Deletes),
		ReplicaSync:             "enable",
		ExistingObjectReplicate: onOff(in.ExistingFiles),
	})
	if err == nil {
		err = c.s3.SetBucketReplication(ctx, bucket, rules)
	}
	if err != nil {
		// Do not leave the connection and its password behind
		if cleanupErr := c.admin.RemoveRemoteTarget(ctx, bucket, arn); cleanupErr != nil {
			LogError("unable to remove the remote target of bucket %s: %v", bucket, cleanupErr)
		}
	}
	return err
}

func removeBucketReplication(ctx context.Context, c bucketSettingsClients, bucket, id string) error {
	rules, err := c.s3.GetBucketReplication(ctx, bucket)
	if err != nil {
		return err
	}
	arn, kept, shared := "", []replication.Rule{}, false
	for _, rule := range rules.Rules {
		if rule.ID == id {
			arn = rule.Destination.Bucket
		} else {
			kept = append(kept, rule)
		}
	}
	if arn == "" {
		return badInput("This copy rule no longer exists. Open the page again.")
	}
	for _, rule := range kept {
		shared = shared || rule.Destination.Bucket == arn
	}
	if len(kept) == 0 {
		err = c.s3.RemoveBucketReplication(ctx, bucket)
	} else {
		rules.Rules = kept
		err = c.s3.SetBucketReplication(ctx, bucket, rules)
	}
	if err != nil || shared {
		return err
	}
	// The server can remove the connection itself when the last rule is gone
	targets, err := c.admin.ListRemoteTargets(ctx, bucket, string(madmin.ReplicationService))
	if err != nil {
		return err
	}
	for _, target := range targets {
		if target.Arn == arn {
			return c.admin.RemoveRemoteTarget(ctx, bucket, arn)
		}
	}
	return nil
}
