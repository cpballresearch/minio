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
	"regexp"
	"slices"
	"sort"
	"strings"

	"github.com/go-openapi/runtime/middleware"
	"github.com/minio/console/api/operations"
	systemApi "github.com/minio/console/api/operations/system"
	"github.com/minio/console/models"
	"github.com/minio/madmin-go/v3"
)

// serverSubsystems are the parts of the server configuration that the console can change
var serverSubsystems = []string{
	madmin.NotifyWebhookSubSys, madmin.NotifyKafkaSubSys, madmin.NotifyMySQLSubSys, madmin.NotifyPostgresSubSys,
	madmin.NotifyRedisSubSys, madmin.NotifyAMQPSubSys, madmin.NotifyMQTTSubSys, madmin.NotifyNATSSubSys,
	madmin.NotifyNSQSubSys, madmin.NotifyESSubSys,
	madmin.IdentityLDAPSubSys, madmin.IdentityOpenIDSubSys,
	madmin.AuditWebhookSubSys, madmin.AuditKafkaSubSys, madmin.LoggerWebhookSubSys,
}

var (
	validSettingTarget = regexp.MustCompile(`^[A-Za-z0-9_-]{0,64}$`)
	validSettingKey    = regexp.MustCompile(`^[a-z0-9_]{1,64}$`)
)

// connectionSecrets can have a password inside, but the server does not hide them
var connectionSecrets = []string{"dsn_string", "connection_string", "url"}

func registerServerSettingsHandlers(api *operations.ConsoleAPI) {
	api.SystemGetServerSettingsHandler = systemApi.GetServerSettingsHandlerFunc(func(params systemApi.GetServerSettingsParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewGetServerSettingsDefault)
		}
		settings, err := getServerSettings(ctx, client)
		if err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewGetServerSettingsDefault)
		}
		return systemApi.NewGetServerSettingsOK().WithPayload(settings)
	})
	api.SystemSetServerSettingHandler = systemApi.SetServerSettingHandlerFunc(func(params systemApi.SetServerSettingParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewSetServerSettingDefault)
		}
		line, err := settingLine(params.Subsystem, params.Body.Target, params.Body.Values)
		if err != nil {
			return usersError(ctx, err, systemApi.NewSetServerSettingDefault)
		}
		restart, err := client.SetConfigKV(ctx, line)
		if err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewSetServerSettingDefault)
		}
		return systemApi.NewSetServerSettingOK().WithPayload(&models.ServerSettingSaved{Restart: restart})
	})
	api.SystemDeleteServerSettingHandler = systemApi.DeleteServerSettingHandlerFunc(func(params systemApi.DeleteServerSettingParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewDeleteServerSettingDefault)
		}
		target := ""
		if params.Target != nil {
			target = *params.Target
		}
		name, err := settingName(params.Subsystem, target)
		if err != nil {
			return usersError(ctx, err, systemApi.NewDeleteServerSettingDefault)
		}
		restart, err := client.DelConfigKV(ctx, name)
		if err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewDeleteServerSettingDefault)
		}
		return systemApi.NewDeleteServerSettingOK().WithPayload(&models.ServerSettingSaved{Restart: restart})
	})
	api.SystemRestartServerHandler = systemApi.RestartServerHandlerFunc(func(params systemApi.RestartServerParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewRestartServerDefault)
		}
		if err := client.ServiceRestartV2(ctx); err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewRestartServerDefault)
		}
		return systemApi.NewRestartServerNoContent()
	})
	api.SystemListLdapAccessHandler = systemApi.ListLdapAccessHandlerFunc(func(params systemApi.ListLdapAccessParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewListLdapAccessDefault)
		}
		list, err := listLDAPAccess(ctx, client)
		if err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewListLdapAccessDefault)
		}
		return systemApi.NewListLdapAccessOK().WithPayload(list)
	})
	api.SystemSetLdapAccessHandler = systemApi.SetLdapAccessHandlerFunc(func(params systemApi.SetLdapAccessParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := NewMinioAdminClient(ctx, session)
		if err != nil {
			return usersError(ctx, err, systemApi.NewSetLdapAccessDefault)
		}
		if err := setLDAPAccess(ctx, client, params.Body); err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewSetLdapAccessDefault)
		}
		list, err := listLDAPAccess(ctx, client)
		if err != nil {
			return usersError(ctx, explainServerError(err), systemApi.NewSetLdapAccessDefault)
		}
		return systemApi.NewSetLdapAccessOK().WithPayload(list)
	})
}

// settingName is the name that the server uses, such as notify_webhook:myapp
func settingName(subsystem, target string) (string, error) {
	if !slices.Contains(serverSubsystems, subsystem) {
		return "", badInput("The setting %q cannot be changed here.", subsystem)
	}
	if !validSettingTarget.MatchString(target) {
		return "", badInput("The name can have letters, numbers, hyphens and underscores.")
	}
	if target == "" || target == madmin.Default {
		return subsystem, nil
	}
	return subsystem + madmin.SubSystemSeparator + target, nil
}

// settingLine writes the values in the format of the server: name key="value" key="value"
func settingLine(subsystem, target string, values map[string]string) (string, error) {
	line, err := settingName(subsystem, target)
	if err != nil {
		return "", err
	}
	if len(values) == 0 {
		return "", badInput("Fill in the fields first.")
	}
	keys := make([]string, 0, len(values))
	for key := range values {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	for _, key := range keys {
		value := strings.TrimSpace(values[key])
		if !validSettingKey.MatchString(key) {
			return "", badInput("The field %q is not allowed.", key)
		}
		// A quote or a new line would end the value and start another setting
		if strings.ContainsAny(value, "\"\r\n\x00") {
			return "", badInput("The field %q cannot have quotes or new lines.", key)
		}
		line += " " + key + `="` + value + `"`
	}
	return line, nil
}

// settingModel hides saved passwords: the browser only learns that they exist
func settingModel(config madmin.SubsysConfig) *models.ServerSetting {
	out := &models.ServerSetting{
		Subsystem: config.SubSystem,
		Target:    config.Target,
		Enabled:   true, // the server leaves the key out when it is on
		Values:    map[string]string{},
	}
	if out.Target == madmin.Default {
		out.Target = ""
	}
	for _, kv := range config.KV {
		value := kv.Value
		if kv.EnvOverride != nil {
			out.FromEnvironment = true
			value = kv.EnvOverride.Value
		}
		switch {
		case kv.Key == madmin.EnableKey:
			out.Enabled = value != madmin.EnableOff
		case strings.Contains(value, "*redacted*"), value != "" && slices.Contains(connectionSecrets, kv.Key):
			out.SavedSecrets = append(out.SavedSecrets, kv.Key)
		default:
			out.Values[kv.Key] = value
		}
	}
	return out
}

func getServerSettings(ctx context.Context, client *madmin.AdminClient) (*models.ServerSettings, error) {
	info, err := client.ServerInfo(ctx)
	if err != nil {
		return nil, err
	}
	// The bucket count in ServerInfo is as old as the last scan
	account, err := client.AccountInfo(ctx, madmin.AccountOpts{})
	if err != nil {
		return nil, err
	}
	out := &models.ServerSettings{
		NotificationTargets: info.SQSARN,
		FtpAddress:          GlobalMinIOConfig.FTPAddress,
		SftpAddress:         GlobalMinIOConfig.SFTPAddress,
		MetricsPublic:       GlobalMinIOConfig.MetricsPublic,
		Buckets:             int64(len(account.Buckets)),
		Objects:             int64(info.Objects.Count),
		Usage:               int64(info.Usage.Size),
	}
	for _, server := range info.Servers {
		if out.Version == "" {
			out.Version, out.Uptime = server.Version, server.Uptime
		}
		for _, disk := range server.Disks {
			out.DrivesTotal++
			if disk.State == madmin.DriveStateOk {
				out.DrivesOnline++
			}
			out.DiskUsed += int64(disk.UsedSpace)
			out.DiskTotal += int64(disk.TotalSpace)
		}
	}
	if kms, err := client.KMSStatus(ctx); err == nil { // an error means that no key system is set up
		out.EncryptionReady, out.EncryptionKey = true, kms.DefaultKeyID
	}
	for _, subsystem := range serverSubsystems {
		raw, err := client.GetConfigKV(ctx, subsystem)
		if err != nil {
			return nil, err
		}
		configs, err := madmin.ParseServerConfigOutput(string(raw))
		if err != nil {
			return nil, err
		}
		for _, config := range configs {
			out.Settings = append(out.Settings, settingModel(config))
		}
	}
	return out, nil
}

func listLDAPAccess(ctx context.Context, client *madmin.AdminClient) (*models.LdapAccessList, error) {
	mapped, err := client.GetLDAPPolicyEntities(ctx, madmin.PolicyEntitiesQuery{})
	if err != nil {
		return nil, err
	}
	out := &models.LdapAccessList{Access: ldapAccess(mapped.PolicyMappings)}
	policies, err := client.ListCannedPolicies(ctx)
	if err != nil {
		return nil, err
	}
	for name := range policies {
		out.Policies = append(out.Policies, name)
	}
	sort.Strings(out.Policies)
	return out, nil
}

// ldapAccess turns the list per policy, as the server gives it, into a list per user and group
func ldapAccess(mappings []madmin.PolicyEntities) []*models.LdapAccess {
	out := []*models.LdapAccess{}
	add := func(policy, name string, group bool) {
		for _, entry := range out {
			if entry.Name == name && entry.Group == group {
				entry.Policies = append(entry.Policies, policy)
				return
			}
		}
		out = append(out, &models.LdapAccess{Name: name, Group: group, Policies: []string{policy}})
	}
	for _, mapping := range mappings {
		for _, user := range mapping.Users {
			add(mapping.Policy, user, false)
		}
		for _, group := range mapping.Groups {
			add(mapping.Policy, group, true)
		}
	}
	return out
}

func setLDAPAccess(ctx context.Context, client *madmin.AdminClient, in *models.SetLdapAccessRequest) error {
	request := madmin.PolicyAssociationReq{Policies: []string{*in.Policy}}
	if in.Group {
		request.Group = strings.TrimSpace(*in.Name)
	} else {
		request.User = strings.TrimSpace(*in.Name)
	}
	var err error
	if in.Remove {
		_, err = client.DetachPolicyLDAP(ctx, request)
	} else {
		_, err = client.AttachPolicyLDAP(ctx, request)
	}
	return err
}
