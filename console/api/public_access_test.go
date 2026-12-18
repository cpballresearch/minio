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
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestPublicAccess(t *testing.T) {
	ctx := context.Background()
	stored := ""
	client := minioClientMock{
		getBucketPolicyMock: func(string) (string, error) { return stored, nil },
		setBucketPolicyWithContextMock: func(_ context.Context, _, policy string) error {
			stored = policy
			return nil
		},
	}
	read := func() string {
		access, err := getPublicAccess(ctx, client, "photos")
		assert.NoError(t, err)
		return access
	}

	assert.Equal(t, "private", read())
	assert.NoError(t, setPublicAccess(ctx, client, "photos", "view"))
	assert.Equal(t, "view", read())

	// a policy that also allows uploads must never be shown as view only
	stored = `{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetObject","s3:PutObject"],"Resource":["arn:aws:s3:::photos/*"]}]}`
	assert.Equal(t, "custom", read())

	assert.NoError(t, setPublicAccess(ctx, client, "photos", "private"))
	assert.Equal(t, "private", read())
}
