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

import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  InformativeMessage,
  ModalBox,
  RadioGroup,
  UsersIcon,
} from "mds";
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  ManagedUser,
  ManagedUserRole,
  PublicAccess,
} from "../../../api/consoleApi";
import BucketAccessList, { AccessLevel } from "../Users/BucketAccessList";

interface IBucketAccessModal {
  bucketName: string;
  onClose: () => void;
  onSaved: () => void;
}

const BucketAccessModal = ({
  bucketName,
  onClose,
  onSaved,
}: IBucketAccessModal) => {
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [savedPublic, setSavedPublic] = useState<PublicAccess["access"] | null>(
    null,
  );
  const [publicAccess, setPublicAccess] =
    useState<PublicAccess["access"]>("private");
  const [access, setAccess] = useState<Record<string, AccessLevel>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const levelOf = (user: ManagedUser): AccessLevel =>
    user.buckets?.find((g) => g.bucket === bucketName)?.access || "none";

  useEffect(() => {
    // Loaded again on open: saving writes the complete access list of a user
    Promise.all([
      api.users.listManagedUsers(),
      api.buckets.getPublicAccess(bucketName),
    ])
      .then(([usersRes, publicRes]) => {
        setUsers(usersRes.data.users || []);
        setSavedPublic(publicRes.data.access);
        setPublicAccess(publicRes.data.access);
      })
      .catch((err) =>
        setError(
          errorToHandler(err.error).errorMessage ||
            "Access could not be loaded",
        ),
      );
  }, [bucketName]);

  const subUsers = (users || []).filter((u) => u.role === ManagedUserRole.User);

  const save = async () => {
    setSaving(true);
    setError("");
    let current = "Public access";
    try {
      if (publicAccess !== savedPublic && publicAccess !== "custom") {
        await api.buckets.setPublicAccess(bucketName, { access: publicAccess });
        setSavedPublic(publicAccess);
      }
      for (const user of subUsers) {
        current = user.name || "";
        const level = access[current] ?? levelOf(user);
        if (level === levelOf(user)) {
          continue;
        }
        const buckets = (user.buckets || []).filter(
          (g) => g.bucket !== bucketName,
        );
        if (level !== "none") {
          buckets.push({ bucket: bucketName, access: level });
        }
        await api.users.saveManagedUser(current, {
          role: ManagedUserRole.User,
          enabled: user.enabled,
          buckets,
        });
      }
      onSaved();
    } catch (err: any) {
      setSaving(false);
      setError(
        `${current}: ${errorToHandler(err.error).errorMessage || "access could not be saved"}`,
      );
    }
  };

  return (
    <ModalBox
      open
      onClose={onClose}
      title={`Access to ${bucketName}`}
      titleIcon={<UsersIcon />}
      customMaxWidth={560}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {savedPublic && (
          <Box>
            <Box sx={{ fontWeight: 600, marginBottom: 6 }}>
              People without a login
            </Box>
            <Box role="group" aria-label="People without a login">
              <RadioGroup
                id="public-access"
                name="public-access"
                displayInColumn
                currentValue={publicAccess}
                selectorOptions={[
                  { value: "private", label: "Private: no access" },
                  {
                    value: "view",
                    label: "Public: anyone with a file link can open it",
                  },
                  ...(savedPublic === "custom"
                    ? [{ value: "custom", label: "Custom rule: keep as it is" }]
                    : []),
                ]}
                onChange={(e) =>
                  setPublicAccess(e.target.value as PublicAccess["access"])
                }
              />
            </Box>
            {publicAccess === "view" && (
              <InformativeMessage
                variant="warning"
                title="Public bucket"
                message="Anyone who knows or guesses a file name can open that file. They cannot list, upload or delete files."
              />
            )}
            {publicAccess === "custom" && (
              <InformativeMessage
                variant="warning"
                title="Custom rule"
                message="This rule was set outside this page. It may let strangers do more than open files."
              />
            )}
          </Box>
        )}
        <Box>
          <Box sx={{ fontWeight: 600, marginBottom: 6 }}>Users</Box>
          <span>Admins always have full access and are not listed.</span>
        </Box>
        {subUsers.length > 0 && (
          <BucketAccessList
            names={subUsers.map((u) => u.name || "")}
            access={{
              ...Object.fromEntries(subUsers.map((u) => [u.name, levelOf(u)])),
              ...access,
            }}
            onChange={setAccess}
          />
        )}
        {users && subUsers.length === 0 && (
          <span>There are no sub users yet. Create one on the Users page.</span>
        )}
        {error !== "" && (
          <InformativeMessage
            variant="error"
            title="Something went wrong"
            message={error}
          />
        )}
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button
            id="cancel-access"
            variant="regular"
            label="Cancel"
            onClick={onClose}
          />
          <Button
            id="save-access"
            variant="callAction"
            label="Save"
            disabled={saving || !savedPublic}
            onClick={save}
          />
        </Box>
      </Box>
    </ModalBox>
  );
};

export default BucketAccessModal;
