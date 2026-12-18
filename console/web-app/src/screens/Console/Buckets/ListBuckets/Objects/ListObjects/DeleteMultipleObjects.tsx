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

import React, { useState } from "react";
import { useSelector } from "react-redux";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import { BucketVersioningResponse } from "api/consoleApi";
import { ErrorResponseHandler } from "../../../../../../common/types";
import { AppState } from "../../../../../../store";
import { isVersionedMode } from "../../../../../../utils/validationFunctions";
import { Alert } from "../../../../../../components/ui/alert";
import { ConfirmDialog } from "../../../../../../components/ui/dialog";
import { Switch } from "../../../../../../components/ui/field";
import useApi from "../../../../Common/Hooks/useApi";
import BypassGovernance from "./BypassGovernance";

interface IDeleteObjectProps {
  closeDeleteModalAndRefresh: (refresh: boolean) => void;
  deleteOpen: boolean;
  selectedObjects: string[];
  selectedBucket: string;
  versioning: BucketVersioningResponse;
}

const DeleteObject = ({
  closeDeleteModalAndRefresh,
  deleteOpen,
  selectedBucket,
  selectedObjects,
  versioning,
}: IDeleteObjectProps) => {
  const [error, setError] = useState<string>("");
  const [deletingOne, setDeletingOne] = useState<boolean>(false);
  const [deleteVersions, setDeleteVersions] = useState<boolean>(false);
  const [bypassGovernance, setBypassGovernance] = useState<boolean>(false);

  const retentionConfig = useSelector(
    (state: AppState) => state.objectBrowser.retentionConfig,
  );

  const onSuccess = () => closeDeleteModalAndRefresh(true);
  const onError = (err: ErrorResponseHandler) => setError(errorText(err));

  const [deletingMany, invokeDeleteApi] = useApi(onSuccess, onError);

  const onConfirmDelete = () => {
    setError("");
    if (selectedObjects.length !== 1) {
      invokeDeleteApi(
        "POST",
        `/api/v1/buckets/${selectedBucket}/delete-objects?all_versions=${deleteVersions}${
          bypassGovernance ? "&bypass=true" : ""
        }`,
        selectedObjects.map((path) => ({
          path,
          versionID: "",
          recursive: path.endsWith("/"),
        })),
      );
      return;
    }

    setDeletingOne(true);
    const [prefix] = selectedObjects;
    api.buckets
      .deleteObject(
        selectedBucket,
        {
          prefix,
          all_versions: deleteVersions,
          bypass: bypassGovernance,
          recursive: prefix.endsWith("/"), // a folder
        },
        { format: "json" }, // keeps the server error message
      )
      .then(onSuccess)
      .catch((err) => {
        setError(
          [
            "Could not delete object",
            errorText(errorToHandler(err.error)),
            retentionConfig &&
              "Please check retention mode and if object is WORM protected",
          ]
            .filter(Boolean)
            .join(". "),
        );
        setDeletingOne(false);
      });
  };

  if (!deleteOpen) {
    return null;
  }

  return (
    <ConfirmDialog
      title="Delete Objects"
      confirmLabel="Delete"
      busy={deletingOne || deletingMany}
      error={error}
      onConfirm={onConfirmDelete}
      onClose={() => closeDeleteModalAndRefresh(false)}
    >
      <p>
        Are you sure you want to delete{" "}
        {selectedObjects.length === 1 ? (
          <strong className="text-foreground [overflow-wrap:anywhere]">
            {selectedObjects[0]}
          </strong>
        ) : (
          `the selected ${selectedObjects.length} objects`
        )}
        ?
      </p>
      {isVersionedMode(versioning?.status) && (
        <Switch
          id="delete-versions"
          label="Delete All Versions"
          checked={deleteVersions}
          onChange={setDeleteVersions}
        />
      )}
      {deleteVersions && (
        <>
          <BypassGovernance
            bucketName={selectedBucket}
            checked={bypassGovernance}
            onChange={setBypassGovernance}
          />
          <Alert variant="danger">
            This will remove the objects as well as all of their versions. This
            action is irreversible.
          </Alert>
        </>
      )}
    </ConfirmDialog>
  );
};

export default DeleteObject;
