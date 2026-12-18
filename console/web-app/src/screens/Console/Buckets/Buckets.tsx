// This file is part of MinIO Console Server
// Copyright (c) 2022 MinIO, Inc.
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

import React, { Fragment, useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  AddIcon,
  Box,
  Button,
  DataTable,
  InformativeMessage,
  PageLayout,
  UsersIcon,
} from "mds";
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  Bucket,
  ManagedUser,
  ManagedUserRole,
  PublicAccess,
} from "../../../api/consoleApi";
import { niceBytesInt } from "../../../common/utils";
import { AppState, useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import useWindowWidth from "../Common/Hooks/useWindowWidth";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import { setAddBucketOpen } from "./ListBuckets/AddBucket/addBucketsSlice";
import DeleteBucketModal from "./ListBuckets/DeleteBucketModal";
import BucketAccessModal from "./BucketAccessModal";

const Buckets = () => {
  const dispatch = useAppDispatch();
  const narrow = useWindowWidth() <= 600;
  const navigate = useNavigate();
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [publicAccess, setPublicAccess] = useState<
    Record<string, PublicAccess["access"] | "unknown">
  >({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [sharing, setSharing] = useState<string>("");
  const [deleting, setDeleting] = useState<string>("");

  const loadingSidebar = useSelector(
    (state: AppState) => state.system.loadBucketsListing,
  );

  const load = useCallback(() => {
    setError("");
    Promise.all([api.buckets.listBuckets(), api.users.listManagedUsers()])
      .then(([bucketsRes, usersRes]) => {
        const list = bucketsRes.data.buckets || [];
        setBuckets(list);
        setUsers(usersRes.data.users || []);
        // shortcut: one request per bucket, add a combined endpoint at hundreds of buckets
        return Promise.all(
          list.map((b) =>
            api.buckets
              .getPublicAccess(b.name)
              .then((res) => [b.name, res.data.access])
              .catch(() => [b.name, "unknown"]),
          ),
        ).then((entries) => setPublicAccess(Object.fromEntries(entries)));
      })
      .catch((err) =>
        setError(
          errorToHandler(err.error).errorMessage ||
            "Buckets could not be loaded",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  // The sidebar list reloads after a bucket is created or deleted, so follow it
  useEffect(() => {
    if (!loadingSidebar) {
      load();
    }
  }, [loadingSidebar, load]);

  const publicLabel = (bucket: Bucket) =>
    ({
      private: "Private",
      view: "Public",
      custom: "Custom",
      unknown: "Unknown",
    })[publicAccess[bucket.name]] || "";

  const sharedWith = (bucket: Bucket) =>
    users
      .filter(
        (u) =>
          u.role === ManagedUserRole.User &&
          u.buckets?.some((g) => g.bucket === bucket.name),
      )
      .map((u) => u.name)
      .join(", ") || "Admins only";

  return (
    <Fragment>
      <PageHeaderWrapper label="Buckets" />
      <PageLayout>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <span>Choose who can open each bucket.</span>
          <Button
            id="create-bucket-page"
            variant="callAction"
            icon={<AddIcon />}
            label="Create Bucket"
            onClick={() => dispatch(setAddBucketOpen(true))}
          />
        </Box>
        {error !== "" && (
          <Box sx={{ marginBottom: 16 }}>
            <InformativeMessage
              variant="error"
              title="Something went wrong"
              message={error}
            />
          </Box>
        )}
        <DataTable
          idField="name"
          entityName="Buckets"
          isLoading={loading}
          records={buckets}
          customEmptyMessage="No buckets yet."
          customPaperHeight="calc(100vh - 260px)"
          itemActions={[
            {
              type: "view",
              tooltip: "Open",
              onClick: (b) => navigate(`/browser/${b.name}`),
            },
            // Phones have no room for the labelled button
            ...(narrow
              ? [
                  {
                    type: <UsersIcon />,
                    tooltip: "Manage access",
                    onClick: (b: Bucket) => setSharing(b.name),
                  },
                ]
              : []),
            {
              type: "delete",
              tooltip: "Delete",
              onClick: (b) => setDeleting(b.name),
            },
          ]}
          columns={[
            { label: "Name", elementKey: "name" },
            {
              label: "Files",
              elementKey: "objects",
              width: 90,
              renderFunction: (n: number) => (n || 0).toLocaleString(),
            },
            {
              label: "Size",
              elementKey: "size",
              width: 100,
              renderFunction: (n: number) => niceBytesInt(n || 0),
            },
            {
              label: "Visibility",
              elementKey: "access",
              width: 100,
              renderFullObject: true,
              renderFunction: publicLabel,
            },
            {
              label: "Users",
              elementKey: "access",
              renderFullObject: true,
              renderFunction: sharedWith,
            },
            {
              label: "",
              elementKey: "access",
              width: 160,
              renderFullObject: true,
              renderFunction: (b: Bucket) => (
                <Button
                  id={`manage-access-${b.name}`}
                  variant="regular"
                  label="Manage access"
                  sx={{ height: 30, padding: "0 10px" }}
                  onClick={(e) => {
                    e.stopPropagation(); // a click on the row opens the bucket
                    setSharing(b.name);
                  }}
                />
              ),
            },
          ].slice(0, narrow ? 1 : undefined)}
        />
        {sharing !== "" && (
          <BucketAccessModal
            bucketName={sharing}
            onClose={() => setSharing("")}
            onSaved={() => {
              dispatch(setSnackBarMessage(`Access to "${sharing}" saved`));
              setSharing("");
              load();
            }}
          />
        )}
        {deleting !== "" && (
          <DeleteBucketModal
            bucketName={deleting}
            returnTo="/buckets"
            onClose={() => setDeleting("")}
          />
        )}
      </PageLayout>
    </Fragment>
  );
};

export default Buckets;
