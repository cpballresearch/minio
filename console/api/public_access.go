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
	"fmt"
	"strings"

	"github.com/go-openapi/runtime/middleware"
	"github.com/go-openapi/swag"
	"github.com/minio/console/api/operations"
	bucketApi "github.com/minio/console/api/operations/bucket"
	"github.com/minio/console/models"
	minioIAMPolicy "github.com/minio/pkg/v3/policy"
)

func registerPublicAccessHandlers(api *operations.ConsoleAPI) {
	api.BucketGetPublicAccessHandler = bucketApi.GetPublicAccessHandlerFunc(func(params bucketApi.GetPublicAccessParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := newMinioClient(session, getClientIP(params.HTTPRequest))
		if err != nil {
			return usersError(ctx, err, bucketApi.NewGetPublicAccessDefault)
		}
		access, err := getPublicAccess(ctx, minioClient{client: client}, params.Name)
		if err != nil {
			return usersError(ctx, err, bucketApi.NewGetPublicAccessDefault)
		}
		return bucketApi.NewGetPublicAccessOK().WithPayload(&models.PublicAccess{Access: swag.String(access)})
	})
	api.BucketSetPublicAccessHandler = bucketApi.SetPublicAccessHandlerFunc(func(params bucketApi.SetPublicAccessParams, session *models.Principal) middleware.Responder {
		ctx := params.HTTPRequest.Context()
		client, err := newMinioClient(session, getClientIP(params.HTTPRequest))
		if err != nil {
			return usersError(ctx, err, bucketApi.NewSetPublicAccessDefault)
		}
		if err := setPublicAccess(ctx, minioClient{client: client}, params.Name, *params.Body.Access); err != nil {
			return usersError(ctx, err, bucketApi.NewSetPublicAccessDefault)
		}
		return bucketApi.NewSetPublicAccessOK().WithPayload(&models.PublicAccess{Access: params.Body.Access})
	})
}

// publicViewPolicy lets anyone open a file if they know its name. Unlike the PUBLIC access of
// setBucketAccessPolicy, it does not let strangers list, upload or delete files.
func publicViewPolicy(bucket string) string {
	return fmt.Sprintf(`{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetObject"],"Resource":["arn:aws:s3:::%s/*"]}]}`, bucket)
}

func getPublicAccess(ctx context.Context, client MinioClient, bucket string) (string, error) {
	raw, err := client.getBucketPolicy(ctx, bucket)
	if err != nil {
		return "", err
	}
	if raw == "" {
		return models.PublicAccessAccessPrivate, nil
	}
	current, err := minioIAMPolicy.ParseBucketPolicyConfig(strings.NewReader(raw), bucket)
	if err != nil {
		return "", err
	}
	view, err := minioIAMPolicy.ParseBucketPolicyConfig(strings.NewReader(publicViewPolicy(bucket)), bucket)
	if err != nil {
		return "", err
	}
	switch {
	case len(current.Statements) == 0:
		return models.PublicAccessAccessPrivate, nil
	case current.Equals(*view):
		return models.PublicAccessAccessView, nil
	}
	return models.PublicAccessAccessCustom, nil
}

func setPublicAccess(ctx context.Context, client MinioClient, bucket, access string) error {
	document := "" // removes the policy, which makes the bucket private
	if access == models.SetPublicAccessRequestAccessView {
		document = publicViewPolicy(bucket)
	}
	return client.setBucketPolicyWithContext(ctx, bucket, document)
}
