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
import {
  AddIcon,
  Box,
  Button,
  ConfirmDeleteIcon,
  DataTable,
  InformativeMessage,
  PageLayout,
} from "mds";
import { api } from "api";
import { errorToHandler } from "api/errors";
import { ManagedUser, ManagedUserRole } from "../../../api/consoleApi";
import { useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import useWindowWidth from "../Common/Hooks/useWindowWidth";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import ConfirmDialog from "../Common/ModalWrapper/ConfirmDialog";
import UserModal from "./UserModal";

const accessSummary = (user: ManagedUser) => {
  if (user.role === ManagedUserRole.Admin) {
    return "All buckets";
  }
  const parts = (user.buckets || []).map(
    (g) => `${g.bucket} (${g.access === "edit" ? "edit" : "view"})`,
  );
  if ((user.otherPolicies || []).length > 0) {
    parts.push("extra policies");
  }
  return parts.join(", ") || "No access";
};

const Users = () => {
  const dispatch = useAppDispatch();
  const narrow = useWindowWidth() <= 600;
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [bucketNames, setBucketNames] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  // undefined: closed, null: create a new user
  const [editing, setEditing] = useState<ManagedUser | null | undefined>();
  const [deleting, setDeleting] = useState<ManagedUser | null>(null);
  const [deleteBusy, setDeleteBusy] = useState<boolean>(false);

  const load = useCallback(() => {
    setError("");
    Promise.all([api.users.listManagedUsers(), api.buckets.listBuckets()])
      .then(([usersRes, bucketsRes]) => {
        setUsers(usersRes.data.users || []);
        setBucketNames((bucketsRes.data.buckets || []).map((b) => b.name));
      })
      .catch((err) =>
        setError(
          errorToHandler(err.error).errorMessage || "Users could not be loaded",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const deleteUser = () => {
    const name = deleting?.name || "";
    setDeleteBusy(true);
    api.users
      // Without a format the client drops the error message
      .deleteManagedUser(name, { format: "json" })
      .then(() => {
        dispatch(setSnackBarMessage(`User "${name}" deleted`));
        load();
      })
      .catch((err) =>
        setError(
          errorToHandler(err.error).errorMessage ||
            "The user could not be deleted",
        ),
      )
      .finally(() => {
        setDeleteBusy(false);
        setDeleting(null);
      });
  };

  return (
    <Fragment>
      <PageHeaderWrapper label="Users" />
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
          <span>
            Admins manage everything. Sub users see only the buckets you give
            them.
          </span>
          <Button
            id="create-user"
            variant="callAction"
            icon={<AddIcon />}
            label="Create User"
            onClick={() => setEditing(null)}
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
          entityName="Users"
          isLoading={loading}
          records={users}
          customEmptyMessage="No users yet. The root account is not listed here."
          customPaperHeight="calc(100vh - 260px)"
          itemActions={[
            { type: "edit", tooltip: "Edit", onClick: setEditing },
            { type: "delete", tooltip: "Delete", onClick: setDeleting },
          ]}
          columns={[
            { label: "Name", elementKey: "name" },
            {
              label: "Role",
              elementKey: "role",
              width: 110,
              renderFunction: (role: ManagedUserRole) =>
                role === ManagedUserRole.Admin ? "Admin" : "Sub user",
            },
            {
              label: "Bucket access",
              elementKey: "buckets",
              renderFullObject: true,
              renderFunction: accessSummary,
            },
            {
              label: "Status",
              elementKey: "enabled",
              width: 100,
              renderFunction: (enabled: boolean) =>
                enabled ? "Active" : "Disabled",
            },
          ].slice(0, narrow ? 1 : undefined)}
        />
        {editing !== undefined && (
          <UserModal
            user={editing}
            bucketNames={bucketNames}
            onClose={() => setEditing(undefined)}
            onSaved={(name) => {
              setEditing(undefined);
              dispatch(setSnackBarMessage(`User "${name}" saved`));
              load();
            }}
          />
        )}
        {deleting && (
          <ConfirmDialog
            isOpen
            title="Delete User"
            titleIcon={<ConfirmDeleteIcon />}
            confirmText="Delete user"
            isLoading={deleteBusy}
            onConfirm={deleteUser}
            onClose={() => setDeleting(null)}
            confirmationContent={
              <span>
                Delete <strong>{deleting.name}</strong>? They lose access at
                once. Their files stay in the buckets.
              </span>
            }
          />
        )}
      </PageLayout>
    </Fragment>
  );
};

export default Users;
