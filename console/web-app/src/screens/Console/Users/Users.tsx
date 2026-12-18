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
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users as UsersIcon,
} from "lucide-react";
import { api } from "api";
import { errorToHandler } from "api/errors";
import { ManagedUser, ManagedUserRole } from "../../../api/consoleApi";
import { useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import useWindowWidth from "../Common/Hooks/useWindowWidth";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import { Alert } from "../../../components/ui/alert";
import { Badge, BadgeList } from "../../../components/ui/badge";
import { Button, IconButton } from "../../../components/ui/button";
import { ConfirmDialog } from "../../../components/ui/dialog";
import { EmptyState, ListSkeleton } from "../../../components/ui/states";
import { Table, Td, Th, Tr } from "../../../components/ui/table";
import UserModal from "./UserModal";

const BucketAccess = ({ user }: { user: ManagedUser }) => {
  if (user.role === ManagedUserRole.Admin) {
    return <>All buckets</>;
  }
  const items = (user.buckets || []).map((g) => `${g.bucket} (${g.access})`);
  if ((user.otherPolicies || []).length > 0) {
    items.unshift("extra policies");
  }
  return items.length > 0 ? (
    <BadgeList items={items} />
  ) : (
    <span className="text-foreground-muted">No access</span>
  );
};

const RoleBadge = ({ user }: { user: ManagedUser }) =>
  user.role === ManagedUserRole.Admin ? (
    <Badge variant="primary">Admin</Badge>
  ) : (
    <Badge>Sub user</Badge>
  );

const StatusBadge = ({ user }: { user: ManagedUser }) =>
  user.enabled ? (
    <Badge dot variant="success">
      Active
    </Badge>
  ) : (
    <Badge dot variant="danger">
      Disabled
    </Badge>
  );

const Users = () => {
  const dispatch = useAppDispatch();
  const narrow = useWindowWidth() < 1024;
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [bucketNames, setBucketNames] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  // undefined: closed, null: create a new user
  const [editing, setEditing] = useState<ManagedUser | null | undefined>();
  const [deleting, setDeleting] = useState<ManagedUser | null>(null);
  const [deleteError, setDeleteError] = useState<string>("");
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
    setDeleteError("");
    api.users
      // Without a format the client drops the error message
      .deleteManagedUser(name, { format: "json" })
      .then(() => {
        dispatch(setSnackBarMessage(`User "${name}" deleted`));
        setDeleting(null);
        load();
      })
      .catch((err) =>
        setDeleteError(
          errorToHandler(err.error).errorMessage ||
            "The user could not be deleted",
        ),
      )
      .finally(() => setDeleteBusy(false));
  };

  const createButton = (id: string) => (
    <Button id={id} icon={Plus} onClick={() => setEditing(null)}>
      Create user
    </Button>
  );

  const actions = (user: ManagedUser) => (
    <span className="flex justify-end">
      <IconButton
        icon={Pencil}
        tooltip="Edit"
        label={`Edit ${user.name}`}
        onClick={() => setEditing(user)}
      />
      <IconButton
        icon={Trash2}
        tooltip="Delete"
        label={`Delete ${user.name}`}
        variant="dangerGhost"
        onClick={() => {
          setDeleteError("");
          setDeleting(user);
        }}
      />
    </span>
  );

  const list = () => {
    if (loading) {
      return <ListSkeleton label="Loading users" />;
    }
    if (users.length === 0) {
      // After a failed load only the error is shown
      return error === "" ? (
        <EmptyState
          icon={UsersIcon}
          title="No users yet"
          action={createButton("create-first-user")}
        >
          Create a user to share buckets with other people. The root account is
          not listed here.
        </EmptyState>
      ) : null;
    }
    if (narrow) {
      return (
        <ul className="flex flex-col gap-3">
          {users.map((user) => (
            <li
              key={user.name}
              className="flex flex-col gap-2 rounded-lg border bg-surface p-card shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="min-w-0 break-words text-base font-semibold">
                  {user.name}
                </h2>
                {actions(user)}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <RoleBadge user={user} />
                <StatusBadge user={user} />
              </div>
              <div>
                <p className="mb-1 text-xs text-foreground-muted">
                  Bucket access
                </p>
                <BucketAccess user={user} />
              </div>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Role</Th>
            <Th>Bucket access</Th>
            <Th>Status</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <Tr key={user.name}>
              <Td className="break-words font-medium">{user.name}</Td>
              <Td>
                <RoleBadge user={user} />
              </Td>
              <Td>
                <BucketAccess user={user} />
              </Td>
              <Td>
                <StatusBadge user={user} />
              </Td>
              <Td>{actions(user)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    );
  };

  return (
    <Fragment>
      <PageHeaderWrapper label="Users" />
      <div className="flex flex-1 flex-col gap-5 bg-background p-page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-foreground-muted">
            Admins manage everything. Sub users see only the buckets you give
            them.
          </p>
          {createButton("create-user")}
        </div>
        {error !== "" && (
          <Alert
            variant="danger"
            title="Users could not be loaded"
            action={
              <Button
                variant="outline"
                icon={RefreshCw}
                onClick={() => {
                  setLoading(true);
                  load();
                }}
              >
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {list()}
      </div>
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
          title="Delete user"
          confirmLabel="Delete user"
          busy={deleteBusy}
          error={deleteError}
          onConfirm={deleteUser}
          onClose={() => setDeleting(null)}
        >
          Delete <strong className="text-foreground">{deleting.name}</strong>?
          They lose access at once. Their files stay in the buckets.
        </ConfirmDialog>
      )}
    </Fragment>
  );
};

export default Users;
