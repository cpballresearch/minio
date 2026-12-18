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
import { useSelector } from "react-redux";
import { X } from "lucide-react";
import { BucketObject } from "api/consoleApi";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import { hasPermission } from "../../../../../../common/SecureComponent";
import { IAM_SCOPES } from "../../../../../../common/SecureComponent/permissions";
import { Alert } from "../../../../../../components/ui/alert";
import { Button } from "../../../../../../components/ui/button";
import {
  ConfirmDialog,
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../../../../components/ui/dialog";
import { Input } from "../../../../../../components/ui/field";
import { selDistSet } from "../../../../../../systemSlice";

interface ITagModal {
  modalOpen: boolean;
  bucketName: string;
  actualInfo: BucketObject;
  onCloseAndUpdate: (refresh: boolean) => void;
}

const AddTagModal = ({
  modalOpen,
  onCloseAndUpdate,
  bucketName,
  actualInfo,
}: ITagModal) => {
  const distributedSetup = useSelector(selDistSet);
  const [newKey, setNewKey] = useState<string>("");
  const [newLabel, setNewLabel] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [deleteKey, setDeleteKey] = useState<string>("");

  const tags = actualInfo.tags || {};
  const tagKeys = Object.keys(tags).filter((key) => tags[key] !== "");
  const currentItem = actualInfo.name?.split("/").pop() || "";

  const can = (...scopes: string[]) => hasPermission(bucketName, scopes);
  const canSee = can(
    IAM_SCOPES.S3_GET_OBJECT_TAGGING,
    IAM_SCOPES.S3_GET_ACTIONS,
  );
  const canAdd = can(
    IAM_SCOPES.S3_PUT_OBJECT_TAGGING,
    IAM_SCOPES.S3_PUT_ACTIONS,
  );
  const canDelete = can(
    IAM_SCOPES.S3_DELETE_OBJECT_TAGGING,
    IAM_SCOPES.S3_DELETE_ACTIONS,
  );

  const saveTags = (newTags: Record<string, string>) => {
    setError("");
    setIsSending(true);
    api.buckets
      .putObjectTags(
        bucketName,
        {
          prefix: actualInfo.name || "",
          version_id: distributedSetup ? actualInfo.version_id || "" : "null",
        },
        { tags: newTags },
        { format: "json" }, // keeps the server error message
      )
      .then(() => onCloseAndUpdate(true))
      .catch((err) => {
        setError(errorText(errorToHandler(err.error)));
        setIsSending(false);
      });
  };

  if (!modalOpen) {
    return null;
  }

  if (deleteKey) {
    return (
      <ConfirmDialog
        title="Delete Tag"
        confirmLabel="Delete Tag"
        busy={isSending}
        error={error}
        onConfirm={() => {
          const { [deleteKey]: removed, ...rest } = tags;
          saveTags(rest);
        }}
        onClose={() => {
          setDeleteKey("");
          setError("");
        }}
      >
        <p className="[overflow-wrap:anywhere]">
          Are you sure you want to delete the tag{" "}
          <strong className="text-foreground">
            {deleteKey} : {tags[deleteKey]}
          </strong>{" "}
          from {currentItem}?
        </p>
      </ConfirmDialog>
    );
  }

  return (
    <Dialog
      title="Edit Tags"
      description={
        <span className="[overflow-wrap:anywhere]">
          Tags for: <strong>{currentItem}</strong>
        </span>
      }
      onClose={() => onCloseAndUpdate(true)}
    >
      <form
        noValidate
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          saveTags({ ...tags, [newKey]: newLabel });
        }}
      >
        <DialogBody>
          {canSee && (
            <div>
              <h3 className="mb-2 font-medium">Current Tags</h3>
              {tagKeys.length === 0 ? (
                <p className="text-foreground-muted">
                  There are no tags for this object
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {tagKeys.map((key) => (
                    <li
                      key={key}
                      className="flex min-h-[2rem] max-w-full items-center rounded-md bg-surface-muted pl-3"
                    >
                      <span className="min-w-0 py-1 [overflow-wrap:anywhere]">
                        {key} : {tags[key]}
                      </span>
                      {canDelete ? (
                        <Button
                          variant="dangerGhost"
                          size="icon"
                          icon={X}
                          aria-label={`Delete tag ${key}`}
                          onClick={() => setDeleteKey(key)}
                        />
                      ) : (
                        <span className="w-3" />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {canAdd && (
            <div className="flex flex-col gap-4">
              <h3 className="font-medium">Add New Tag</h3>
              <Input
                id="newTagKey"
                label="Tag Key"
                placeholder="Enter Tag Key"
                autoComplete="off"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
              />
              <Input
                id="newTagLabel"
                label="Tag Label"
                placeholder="Enter Tag Label"
                autoComplete="off"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
            </div>
          )}
          {error && <Alert variant="danger">{error}</Alert>}
        </DialogBody>
        <DialogFooter>
          <Button
            id="cancel"
            variant="outline"
            disabled={isSending}
            onClick={() => onCloseAndUpdate(true)}
          >
            Close
          </Button>
          {canAdd && (
            <Button
              id="saveTag"
              type="submit"
              loading={isSending}
              disabled={!newKey.trim() || !newLabel.trim()}
            >
              Save
            </Button>
          )}
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default AddTagModal;
