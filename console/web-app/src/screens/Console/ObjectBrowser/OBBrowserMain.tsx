// This file is part of MinIO Console Server
// Copyright (c) 2025 MinIO, Inc.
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

import React, { Fragment, useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";
import { Package, Plus } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { EmptyState, ListSkeleton } from "../../../components/ui/states";
import { SecureComponent } from "../../../common/SecureComponent";
import {
  CONSOLE_UI_RESOURCE,
  IAM_SCOPES,
  permissionTooltipHelper,
} from "../../../common/SecureComponent/permissions";
import hasPermission from "../../../common/SecureComponent/accessControl";
import { setErrorSnackMessage, setHelpName } from "../../../systemSlice";
import { useAppDispatch } from "../../../store";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import { api } from "../../../api";
import { errorToHandler } from "../../../api/errors";
import HelpMenu from "../HelpMenu";
import { setAddBucketOpen } from "../Buckets/ListBuckets/AddBucket/addBucketsSlice";

const OBBrowserMain = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (loading) {
      const fetchRecords = () => {
        setLoading(true);
        api.buckets
          .listBuckets()
          .then((res) => {
            if (res.data) {
              setLoading(false);

              const data = res.data.buckets || [];

              if (data.length >= 1) {
                navigate(`/browser/${data[0].name}`);
              }
            }
          })
          .catch((err) => {
            setLoading(false);
            dispatch(setErrorSnackMessage(errorToHandler(err)));
          });
      };
      fetchRecords();
    }
  }, [loading, dispatch, navigate]);

  const canListBuckets = hasPermission("*", [
    IAM_SCOPES.S3_LIST_BUCKET,
    IAM_SCOPES.S3_ALL_LIST_BUCKET,
  ]);

  useEffect(() => {
    dispatch(setHelpName("object_browser"));
  }, [dispatch]);

  return (
    <Fragment>
      <PageHeaderWrapper label={"Object Browser"} actions={<HelpMenu />} />
      <div className="flex-1 bg-background p-page">
        {loading ? (
          <ListSkeleton label="Loading buckets" />
        ) : (
          <EmptyState
            icon={Package}
            title="No buckets to show"
            action={
              <SecureComponent
                scopes={[IAM_SCOPES.S3_CREATE_BUCKET]}
                resource={CONSOLE_UI_RESOURCE}
              >
                <Button
                  id="create-first-bucket"
                  icon={Plus}
                  onClick={() => dispatch(setAddBucketOpen(true))}
                >
                  Create bucket
                </Button>
              </SecureComponent>
            }
          >
            A bucket is a place for files, like a folder.
            {!canListBuckets &&
              ` ${permissionTooltipHelper(
                [IAM_SCOPES.S3_LIST_BUCKET, IAM_SCOPES.S3_ALL_LIST_BUCKET],
                "view the buckets on this server",
              )}`}
          </EmptyState>
        )}
      </div>
    </Fragment>
  );
};

export default OBBrowserMain;
