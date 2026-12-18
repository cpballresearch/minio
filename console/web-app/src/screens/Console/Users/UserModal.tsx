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

import React, { useState } from "react";
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  BucketGrant,
  ManagedUser,
  ManagedUserRole,
} from "../../../api/consoleApi";
import { Alert } from "../../../components/ui/alert";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../components/ui/dialog";
import { Input, RadioGroup, Switch } from "../../../components/ui/field";
import BucketAccessList, { AccessLevel } from "./BucketAccessList";

interface IUserModal {
  user: ManagedUser | null; // null creates a new user
  bucketNames: string[];
  onClose: () => void;
  onSaved: (name: string) => void;
}

const UserModal = ({ user, bucketNames, onClose, onSaved }: IUserModal) => {
  const grants = user?.buckets || [];
  const [name, setName] = useState<string>(user?.name || "");
  const [password, setPassword] = useState<string>("");
  const [role, setRole] = useState<ManagedUserRole>(
    user?.role || ManagedUserRole.User,
  );
  // The API leaves out "enabled" when it is false
  const [enabled, setEnabled] = useState<boolean>(!user || !!user.enabled);
  const [access, setAccess] = useState<Record<string, AccessLevel>>(
    Object.fromEntries(grants.map((g) => [g.bucket, g.access])),
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  // Keeps access visible even for a bucket that no longer exists
  const names = Array.from(
    new Set([...bucketNames, ...grants.map((g) => g.bucket)]),
  ).sort();

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    api.users
      .saveManagedUser(name, {
        create: !user,
        password,
        role,
        enabled,
        buckets:
          role === ManagedUserRole.User
            ? (Object.entries(access)
                .filter(([, level]) => level !== "none")
                .map(([bucket, level]) => ({
                  bucket,
                  access: level,
                })) as BucketGrant[])
            : [],
      })
      .then(() => onSaved(name))
      .catch((err) => {
        setSaving(false);
        setError(
          errorToHandler(err.error).errorMessage ||
            "The user could not be saved",
        );
      });
  };

  return (
    <Dialog
      title={user ? `Edit ${user.name}` : "Create user"}
      onClose={onClose}
    >
      <form
        noValidate
        autoComplete="off"
        onSubmit={save}
        className="flex min-h-0 flex-col"
      >
        <DialogBody>
          {!user && (
            <Input
              id="user-name"
              label="User name"
              value={name}
              autoFocus
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <Input
            id="user-password"
            label={user ? "New password" : "Password"}
            hint={
              user
                ? "Leave empty to keep the current password."
                : "At least 8 characters."
            }
            type="password"
            value={password}
            autoComplete="new-password"
            onChange={(e) => setPassword(e.target.value)}
          />
          <RadioGroup
            name="user-role"
            label="Role"
            value={role}
            options={[
              { value: ManagedUserRole.User, label: "Sub user" },
              { value: ManagedUserRole.Admin, label: "Admin" },
            ]}
            onChange={setRole}
          />
          <Switch
            id="user-enabled"
            label="Can sign in"
            hint="Turn off to block this user without deleting them."
            checked={enabled}
            onChange={setEnabled}
          />
          {role === ManagedUserRole.Admin ? (
            <Alert variant="warning" title="Full access">
              An admin can open and delete every bucket, and manage all users.
            </Alert>
          ) : (
            <div className="flex flex-col gap-1.5">
              <h3 className="font-medium">Bucket access</h3>
              {names.length === 0 ? (
                <p className="text-foreground-muted">
                  There are no buckets yet.
                </p>
              ) : (
                <BucketAccessList
                  names={names}
                  access={access}
                  onChange={setAccess}
                />
              )}
            </div>
          )}
          {(user?.otherPolicies || []).length > 0 && (
            <Alert variant="warning" title="Extra access">
              This user also has access through policies set outside this page:{" "}
              {user?.otherPolicies?.join(", ")}. They are kept as they are.
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          {error !== "" && (
            <div className="w-full">
              <Alert variant="danger" title="User not saved">
                {error}
              </Alert>
            </div>
          )}
          <Button id="cancel-user" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            id="save-user"
            type="submit"
            loading={saving}
            disabled={name === "" || (!user && password === "")}
          >
            {user ? "Save" : "Create user"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default UserModal;
