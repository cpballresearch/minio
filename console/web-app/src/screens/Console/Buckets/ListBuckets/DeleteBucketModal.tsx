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
import { useNavigate } from "react-router-dom";
import { api } from "api";
import { errorToHandler } from "api/errors";
import { useAppDispatch } from "../../../../store";
import {
  setBucketLoadListing,
  setSnackBarMessage,
} from "../../../../systemSlice";
import { ConfirmDialog } from "../../../../components/ui/dialog";
import { Input } from "../../../../components/ui/field";

interface IDeleteBucketModal {
  bucketName: string;
  onClose: () => void;
  returnTo?: string;
}

const DeleteBucketModal = ({
  bucketName,
  onClose,
  returnTo = "/browser",
}: IDeleteBucketModal) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [typedName, setTypedName] = useState<string>("");
  const [deleting, setDeleting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const confirmed = typedName === bucketName;

  const deleteBucket = () => {
    if (!confirmed || deleting) {
      return;
    }
    setDeleting(true);
    setError("");
    api.buckets
      // Without a format the client drops the error message
      .deleteBucket(bucketName, { format: "json" })
      .then(() => {
        onClose();
        dispatch(setBucketLoadListing(true));
        dispatch(setSnackBarMessage(`Bucket "${bucketName}" deleted`));
        navigate(returnTo);
      })
      .catch((err) => {
        setDeleting(false);
        setError(
          errorToHandler(err.error).errorMessage ||
            "The bucket could not be deleted",
        );
      });
  };

  return (
    <ConfirmDialog
      title="Delete bucket"
      confirmLabel="Delete bucket"
      busy={deleting}
      disabled={!confirmed}
      error={error}
      onConfirm={deleteBucket}
      onClose={onClose}
    >
      <p>
        This permanently deletes the bucket and its settings. Only an empty
        bucket can be deleted.
      </p>
      <Input
        id="confirm-bucket-name"
        label={
          <>
            Type <strong className="text-foreground">{bucketName}</strong> to
            confirm
          </>
        }
        value={typedName}
        autoFocus
        autoComplete="off"
        onChange={(e) => setTypedName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            deleteBucket();
          }
        }}
      />
    </ConfirmDialog>
  );
};

export default DeleteBucketModal;
