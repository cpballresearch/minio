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
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  ManagedUser,
  ManagedUserRole,
  PublicAccess,
} from "../../../api/consoleApi";
import { Alert } from "../../../components/ui/alert";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../components/ui/dialog";
import { RadioGroup } from "../../../components/ui/field";
import { ListSkeleton } from "../../../components/ui/states";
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
    <Dialog title={`Access to ${bucketName}`} onClose={onClose}>
      <DialogBody>
        {!savedPublic && error === "" && (
          <ListSkeleton label="Loading access" />
        )}
        {savedPublic && (
          <div className="flex flex-col gap-2">
            <RadioGroup
              name="public-access"
              label="People without a login"
              value={publicAccess}
              options={[
                { value: "private", label: "Private" },
                { value: "view", label: "Public" },
                ...(savedPublic === "custom"
                  ? [{ value: "custom" as const, label: "Custom" }]
                  : []),
              ]}
              onChange={setPublicAccess}
            />
            {publicAccess === "private" && (
              <p className="text-xs text-foreground-muted">
                No access without a login.
              </p>
            )}
            {publicAccess === "view" && (
              <Alert variant="warning" title="Public bucket">
                Anyone who knows or guesses a file name can open that file. They
                cannot list, upload or delete files.
              </Alert>
            )}
            {publicAccess === "custom" && (
              <Alert variant="warning" title="Custom rule, kept as it is">
                This rule was set outside this page. It may let strangers do
                more than open files.
              </Alert>
            )}
          </div>
        )}
        {users && (
          <div className="flex flex-col gap-1.5">
            <h3 className="font-medium">Users</h3>
            <p className="text-xs text-foreground-muted">
              Admins always have full access and are not listed.
            </p>
            {subUsers.length > 0 ? (
              <BucketAccessList
                names={subUsers.map((u) => u.name || "")}
                access={{
                  ...Object.fromEntries(
                    subUsers.map((u) => [u.name, levelOf(u)]),
                  ),
                  ...access,
                }}
                onChange={setAccess}
              />
            ) : (
              <p>There are no sub users yet. Create one on the Users page.</p>
            )}
          </div>
        )}
      </DialogBody>
      <DialogFooter>
        {error !== "" && (
          <div className="w-full">
            <Alert variant="danger" title="Something went wrong">
              {error}
            </Alert>
          </div>
        )}
        <Button id="cancel-access" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          id="save-access"
          loading={saving}
          disabled={!savedPublic}
          onClick={save}
        >
          Save
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

export default BucketAccessModal;
