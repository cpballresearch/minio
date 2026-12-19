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
	"testing"

	"github.com/minio/madmin-go/v3"
	"github.com/minio/minio-go/v7/pkg/lifecycle"
	"github.com/stretchr/testify/assert"
)

func TestSettingLine(t *testing.T) {
	line, err := settingLine("notify_webhook", "my-app", map[string]string{"endpoint": " http://app/hook ", "auth_token": "a b"})
	assert.NoError(t, err)
	assert.Equal(t, `notify_webhook:my-app auth_token="a b" endpoint="http://app/hook"`, line)

	line, err = settingLine("identity_ldap", "", map[string]string{"server_addr": "ldap:389"})
	assert.NoError(t, err)
	assert.Equal(t, `identity_ldap server_addr="ldap:389"`, line)

	for name, test := range map[string]struct {
		subsystem, target, key, value string
	}{
		"setting not offered": {"api", "", "requests_max", "1"},
		"line in name":        {"notify_webhook", "a b", "endpoint", "x"},
		"space in key":        {"notify_webhook", "a", "endpoint x", "x"},
		"quote in value":      {"notify_webhook", "a", "endpoint", `x" enable="off`},
		"new line in value":   {"notify_webhook", "a", "endpoint", "x\napi requests_max=1"},
	} {
		_, err := settingLine(test.subsystem, test.target, map[string]string{test.key: test.value})
		assert.Error(t, err, name)
	}
	_, err = settingLine("notify_webhook", "a", nil)
	assert.Error(t, err)
}

func TestSettingModelHidesSecrets(t *testing.T) {
	model := settingModel(madmin.SubsysConfig{SubSystem: "identity_ldap", Target: madmin.Default, KV: []madmin.ConfigKV{
		{Key: "server_addr", Value: "ldap:389"},
		{Key: "lookup_bind_password", Value: "*redacted*"},
		{Key: "dsn_string", Value: "user:password@tcp(db)/files"},
		{Key: "tls_skip_verify", Value: "off", EnvOverride: &madmin.EnvOverride{Name: "X", Value: "on"}},
	}})
	assert.True(t, model.Enabled)
	assert.True(t, model.FromEnvironment)
	assert.Equal(t, "", model.Target)
	assert.Equal(t, []string{"lookup_bind_password", "dsn_string"}, model.SavedSecrets)
	assert.Equal(t, map[string]string{"server_addr": "ldap:389", "tls_skip_verify": "on"}, model.Values)

	off := settingModel(madmin.SubsysConfig{KV: []madmin.ConfigKV{{Key: madmin.EnableKey, Value: madmin.EnableOff}}})
	assert.False(t, off.Enabled)
}

func TestLDAPAccess(t *testing.T) {
	list := ldapAccess([]madmin.PolicyEntities{
		{Policy: "readonly", Users: []string{"anna"}, Groups: []string{"staff"}},
		{Policy: "readwrite", Users: []string{"anna"}},
	})
	assert.Len(t, list, 2)
	assert.Equal(t, []string{"readonly", "readwrite"}, list[0].Policies)
	assert.True(t, list[1].Group)
}

func TestWithCleanupRuleKeepsOtherRules(t *testing.T) {
	current := lifecycle.NewConfiguration()
	current.Rules = []lifecycle.Rule{{ID: "other"}, {ID: cleanupRuleID}}

	next := withCleanupRule(current, 30, 7)
	assert.Len(t, next.Rules, 2)
	assert.Equal(t, "other", next.Rules[0].ID)
	assert.EqualValues(t, 30, next.Rules[1].Expiration.Days)
	assert.EqualValues(t, 7, next.Rules[1].NoncurrentVersionExpiration.NoncurrentDays)

	assert.Len(t, withCleanupRule(next, 0, 0).Rules, 1)
	assert.Empty(t, withCleanupRule(nil, 0, 0).Rules)
}

func TestParseServerURL(t *testing.T) {
	u, err := parseServerURL(" https://backup.example.com:9000/ ")
	assert.NoError(t, err)
	assert.Equal(t, "backup.example.com:9000", u.Host)
	for _, bad := range []string{"", "backup:9000", "ftp://backup", "https://backup/bucket", "https://user:pass@backup", "https://"} {
		_, err := parseServerURL(bad)
		assert.Error(t, err, bad)
	}
}
