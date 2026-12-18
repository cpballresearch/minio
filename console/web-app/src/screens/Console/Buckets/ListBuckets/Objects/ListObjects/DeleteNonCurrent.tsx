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
import { Input } from "../../../../../../components/ui/field";
import BypassGovernance from "./BypassGovernance";

interface IDeleteNonCurrentProps {
  closeDeleteModalAndRefresh: (refresh: boolean) => void;
  deleteOpen: boolean;
  selectedObject: string;
  selectedBucket: string;
}

const CONFIRM_TEXT = "YES, PROCEED";

const DeleteNonCurrentVersions = ({
  closeDeleteModalAndRefresh,
  deleteOpen,
  selectedBucket,
  selectedObject,
}: IDeleteNonCurrentProps) => {
  const [deleteLoading, setDeleteLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [typeConfirm, setTypeConfirm] = useState<string>("");
  const [bypassGovernance, setBypassGovernance] = useState<boolean>(false);

  if (!deleteOpen || !selectedObject) {
    return null;
  }

  const onConfirmDelete = () => {
    setError("");
    setDeleteLoading(true);
    api.buckets
      .deleteObject(
        selectedBucket,
        {
          prefix: selectedObject,
          non_current_versions: true,
          bypass: bypassGovernance,
        },
        { format: "json" }, // keeps the server error message
      )
      .then(() => closeDeleteModalAndRefresh(true))
      .catch((err) => {
        setError(errorText(errorToHandler(err.error)));
        setDeleteLoading(false);
      });
  };

  return (
    <ConfirmDialog
      title="Delete Non-Current versions"
      confirmLabel="Delete"
      busy={deleteLoading}
      disabled={typeConfirm !== CONFIRM_TEXT}
      error={error}
      onConfirm={onConfirmDelete}
      onClose={() => closeDeleteModalAndRefresh(false)}
    >
      <p>
        Are you sure you want to delete all the non-current versions for{" "}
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
      <Input
        id="type-confirm"
        label={
          <>
            To continue please type <strong>{CONFIRM_TEXT}</strong> in the box.
          </>
        }
        autoComplete="off"
        value={typeConfirm}
        onChange={(e) => setTypeConfirm(e.target.value)}
      />
    </ConfirmDialog>
  );
};

export default DeleteNonCurrentVersions;
