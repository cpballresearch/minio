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
import { Box, ConfirmDeleteIcon, InformativeMessage, InputBox } from "mds";
import { api } from "api";
import { errorToHandler } from "api/errors";
import { useAppDispatch } from "../../../../store";
import {
  setBucketLoadListing,
  setSnackBarMessage,
} from "../../../../systemSlice";
import ConfirmDialog from "../../Common/ModalWrapper/ConfirmDialog";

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
      isOpen
      title={"Delete Bucket"}
      titleIcon={<ConfirmDeleteIcon />}
      confirmText={deleting ? "Deleting..." : "Delete bucket"}
      isLoading={deleting}
      confirmButtonProps={{ disabled: !confirmed || deleting }}
      onConfirm={deleteBucket}
      onClose={onClose}
      confirmationContent={
        <Box sx={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <span>
            This permanently deletes the bucket and its settings. Only an empty
            bucket can be deleted.
          </span>
          <label htmlFor="confirm-bucket-name">
            Type <strong>{bucketName}</strong> to confirm
          </label>
          <InputBox
            id={"confirm-bucket-name"}
            name={"confirm-bucket-name"}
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
          {error !== "" && (
            <InformativeMessage
              variant={"error"}
              title={"Bucket not deleted"}
              message={error}
            />
          )}
        </Box>
      }
    />
  );
};

export default DeleteBucketModal;
