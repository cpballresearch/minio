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
import { errorText, errorToHandler } from "api/errors";
import { ConfirmDialog } from "../../../../../../components/ui/dialog";
import BypassGovernance from "../ListObjects/BypassGovernance";

interface IDeleteSelectedVersionsProps {
  closeDeleteModalAndRefresh: (refresh: boolean) => void;
  deleteOpen: boolean;
  selectedVersions: string[];
  selectedObject: string;
  selectedBucket: string;
}

const DeleteSelectedVersions = ({
  closeDeleteModalAndRefresh,
  deleteOpen,
  selectedBucket,
  selectedVersions,
  selectedObject,
}: IDeleteSelectedVersionsProps) => {
  const [deleteLoading, setDeleteLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [bypassGovernance, setBypassGovernance] = useState<boolean>(false);

  const onConfirmDelete = () => {
    setError("");
    setDeleteLoading(true);
    api.buckets
      .deleteMultipleObjects(
        selectedBucket,
        selectedVersions.map((versionID) => ({
          path: selectedObject,
          versionID,
          recursive: false,
        })),
        { all_versions: false, bypass: bypassGovernance },
        { format: "json" }, // keeps the server error message
      )
      .then(() => closeDeleteModalAndRefresh(true))
      .catch((err) => {
        setError(errorText(errorToHandler(err.error)));
        setDeleteLoading(false);
      });
  };

  if (!deleteOpen) {
    return null;
  }

  return (
    <ConfirmDialog
      title="Delete Selected Versions"
      confirmLabel="Delete"
      busy={deleteLoading}
      error={error}
      onConfirm={onConfirmDelete}
      onClose={() => closeDeleteModalAndRefresh(false)}
    >
      <p>
        Are you sure you want to delete the selected {selectedVersions.length}{" "}
        version{selectedVersions.length === 1 ? "" : "s"} for{" "}
        <strong className="text-foreground [overflow-wrap:anywhere]">
          {selectedObject}
        </strong>
        ?
      </p>
      <BypassGovernance
        bucketName={selectedBucket}
        checked={bypassGovernance}
        onChange={setBypassGovernance}
      />
    </ConfirmDialog>
  );
};

export default DeleteSelectedVersions;
