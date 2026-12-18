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
import { errorText } from "api/errors";
import { BucketVersioningResponse } from "api/consoleApi";
import { ErrorResponseHandler } from "../../../../../../common/types";
import { isVersionedMode } from "../../../../../../utils/validationFunctions";
import { Alert } from "../../../../../../components/ui/alert";
import { ConfirmDialog } from "../../../../../../components/ui/dialog";
import { Switch } from "../../../../../../components/ui/field";
import useApi from "../../../../Common/Hooks/useApi";
import BypassGovernance from "./BypassGovernance";

interface IDeleteObjectProps {
  closeDeleteModalAndRefresh: (refresh: boolean) => void;
  deleteOpen: boolean;
  selectedObject: string;
  selectedBucket: string;
  versioningInfo: BucketVersioningResponse | undefined;
  selectedVersion?: string;
}

const DeleteObject = ({
  closeDeleteModalAndRefresh,
  deleteOpen,
  selectedBucket,
  selectedObject,
  versioningInfo,
  selectedVersion = "",
}: IDeleteObjectProps) => {
  const [error, setError] = useState<string>("");
  const [deleteVersions, setDeleteVersions] = useState<boolean>(false);
  const [bypassGovernance, setBypassGovernance] = useState<boolean>(false);

  const [deleteLoading, invokeDeleteApi] = useApi(
    () => closeDeleteModalAndRefresh(true),
    (err: ErrorResponseHandler) => setError(errorText(err)),
  );

  if (!deleteOpen || !selectedObject) {
    return null;
  }

  const onConfirmDelete = () => {
    setError("");
    const recursive = selectedObject.endsWith("/");
    invokeDeleteApi(
      "DELETE",
      `/api/v1/buckets/${encodeURIComponent(selectedBucket)}/objects?prefix=${encodeURIComponent(selectedObject)}${
        selectedVersion !== ""
          ? `&version_id=${encodeURIComponent(selectedVersion)}`
          : `&recursive=${recursive}&all_versions=${deleteVersions}`
      }${bypassGovernance ? "&bypass=true" : ""}`,
    );
  };

  return (
    <ConfirmDialog
      title={selectedVersion ? "Delete Version" : "Delete Object"}
      confirmLabel="Delete"
      busy={deleteLoading}
      error={error}
      onConfirm={onConfirmDelete}
      onClose={() => closeDeleteModalAndRefresh(false)}
    >
      <p>
        Are you sure you want to delete{" "}
        <strong className="text-foreground [overflow-wrap:anywhere]">
          {selectedObject}
        </strong>
        ?
      </p>
      {selectedVersion && (
        <p className="[overflow-wrap:anywhere]">
          Version ID:{" "}
          <strong className="text-foreground">{selectedVersion}</strong>
        </p>
      )}
      {!selectedVersion && isVersionedMode(versioningInfo?.status) && (
        <Switch
          id="delete-versions"
          label="Delete All Versions"
          checked={deleteVersions}
          onChange={setDeleteVersions}
        />
      )}
      {(deleteVersions || selectedVersion) && (
        <BypassGovernance
          bucketName={selectedBucket}
          checked={bypassGovernance}
          onChange={setBypassGovernance}
        />
      )}
      {deleteVersions && (
        <Alert variant="danger">
          This will remove the object as well as all of its versions. This
          action is irreversible.
        </Alert>
      )}
    </ConfirmDialog>
  );
};

export default DeleteObject;
