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
import {
  Box,
  Button,
  InformativeMessage,
  InputBox,
  ModalBox,
  RadioGroup,
  Switch,
  UsersIcon,
} from "mds";
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  BucketGrant,
  ManagedUser,
  ManagedUserRole,
} from "../../../api/consoleApi";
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
    <ModalBox
      open
      onClose={onClose}
      title={user ? `Edit ${user.name}` : "Create User"}
      titleIcon={<UsersIcon />}
      customMaxWidth={560}
    >
      <form noValidate autoComplete="off" onSubmit={save}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {!user && (
            <InputBox
              id="user-name"
              noLabelMinWidth
              label="User name"
              value={name}
              autoFocus
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <InputBox
            id="user-password"
            noLabelMinWidth
            label={user ? "New password" : "Password"}
            type="password"
            value={password}
            autoComplete="new-password"
            placeholder={
              user ? "Leave empty to keep current" : "At least 8 characters"
            }
            onChange={(e) => setPassword(e.target.value)}
          />
          <RadioGroup
            id="user-role"
            name="user-role"
            label="Role"
            currentValue={role}
            selectorOptions={[
              { value: ManagedUserRole.User, label: "Sub user" },
              { value: ManagedUserRole.Admin, label: "Admin" },
            ]}
            onChange={(e) => setRole(e.target.value as ManagedUserRole)}
          />
          <Switch
            id="user-enabled"
            label="Can sign in"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          {role === ManagedUserRole.Admin ? (
            <InformativeMessage
              variant="warning"
              title="Full access"
              message="An admin can open and delete every bucket, and manage all users."
            />
          ) : (
            <Box>
              <Box sx={{ fontWeight: 600, marginBottom: 6 }}>Bucket access</Box>
              {names.length === 0 ? (
                "There are no buckets yet."
              ) : (
                <BucketAccessList
                  names={names}
                  access={access}
                  onChange={setAccess}
                />
              )}
            </Box>
          )}
          {(user?.otherPolicies || []).length > 0 && (
            <InformativeMessage
              variant="warning"
              title="Extra access"
              message={`This user also has access through policies set outside this page: ${user?.otherPolicies?.join(", ")}. They are kept as they are.`}
            />
          )}
          {error !== "" && (
            <InformativeMessage
              variant="error"
              title="User not saved"
              message={error}
            />
          )}
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button
              id="cancel-user"
              type="button"
              variant="regular"
              label="Cancel"
              onClick={onClose}
            />
            <Button
              id="save-user"
              type="submit"
              variant="callAction"
              disabled={saving || name === "" || (!user && password === "")}
              label={user ? "Save" : "Create User"}
            />
          </Box>
        </Box>
      </form>
    </ModalBox>
  );
};

export default UserModal;
