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
import { BucketObject } from "api/consoleApi";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import { useAppDispatch } from "../../../../../../store";
import { ConfirmDialog } from "../../../../../../components/ui/dialog";
import { restoreLocalObjectList } from "../../../../ObjectBrowser/objectBrowserSlice";

interface IRestoreFileVersion {
  restoreOpen: boolean;
  bucketName: string;
  versionToRestore: BucketObject;
  objectPath: string;
  onCloseAndUpdate: (refresh: boolean) => void;
}

const RestoreFileVersion = ({
  versionToRestore,
  bucketName,
  objectPath,
  restoreOpen,
  onCloseAndUpdate,
}: IRestoreFileVersion) => {
  const dispatch = useAppDispatch();
  const [restoreLoading, setRestoreLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const restoreVersion = () => {
    setError("");
    setRestoreLoading(true);

    api.buckets
      .putObjectRestore(
        bucketName,
        {
          prefix: objectPath,
          version_id: versionToRestore.version_id || "",
        },
        { format: "json" },
      ) // keeps the server error message
      .then(() => {
        onCloseAndUpdate(true);
        dispatch(
          restoreLocalObjectList({
            prefix: objectPath,
            objectInfo: versionToRestore,
          }),
        );
      })
      .catch((err) => {
        setError(errorText(errorToHandler(err.error)));
        setRestoreLoading(false);
      });
  };

  if (!restoreOpen) {
    return null;
  }

  return (
    <ConfirmDialog
      title="Restore File Version"
      confirmLabel="Restore"
      confirmVariant="primary"
      busy={restoreLoading}
      error={error}
      onConfirm={restoreVersion}
      onClose={() => onCloseAndUpdate(false)}
    >
      <p className="[overflow-wrap:anywhere]">
        Are you sure you want to restore{" "}
        <strong className="text-foreground">{objectPath}</strong>?
      </p>
      <p className="[overflow-wrap:anywhere]">
        Version ID:{" "}
        <strong className="text-foreground">
          {versionToRestore.version_id}
        </strong>
      </p>
    </ConfirmDialog>
  );
};

export default RestoreFileVersion;
