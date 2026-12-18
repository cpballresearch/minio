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
import { Download } from "lucide-react";
import { BucketObject } from "api/consoleApi";
import { useAppDispatch } from "../../../store";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../components/ui/dialog";
import { Input, Switch } from "../../../components/ui/field";
import { downloadObject } from "./utils";

interface IRenameLongFilename {
  open: boolean;
  bucketName: string;
  internalPaths: string;
  currentItem: string;
  actualInfo: BucketObject;
  closeModal: () => void;
}

const MAX_LENGTH = 200;

const RenameLongFileName = ({
  open,
  closeModal,
  currentItem,
  internalPaths,
  actualInfo,
  bucketName,
}: IRenameLongFilename) => {
  const dispatch = useAppDispatch();
  const [newFileName, setNewFileName] = useState<string>(currentItem);
  const [acceptLongName, setAcceptLongName] = useState<boolean>(false);

  const invalid =
    !newFileName.trim() || (newFileName.length > MAX_LENGTH && !acceptLongName);

  const doDownload = (e: React.FormEvent) => {
    e.preventDefault();
    downloadObject(
      dispatch,
      bucketName,
      internalPaths,
      actualInfo,
      newFileName,
    );
    closeModal();
  };

  if (!open) {
    return null;
  }

  return (
    <Dialog
      title="Rename Download"
      description="The file you are trying to download has a long name. This can cause issues on Windows Systems by trimming the file name after download. We recommend to rename the file download."
      onClose={closeModal}
    >
      <form noValidate onSubmit={doDownload} className="contents">
        <DialogBody>
          <Input
            id="download-filename"
            label="File name"
            autoComplete="off"
            value={newFileName}
            disabled={acceptLongName}
            error={
              newFileName.length > MAX_LENGTH && !acceptLongName
                ? "Filename should be less than 200 characters long."
                : ""
            }
            onChange={(e) => setNewFileName(e.target.value)}
          />
          <Switch
            id="acceptLongName"
            label="Use Original Name"
            checked={acceptLongName}
            onChange={(checked) => {
              setAcceptLongName(checked);
              if (checked) {
                setNewFileName(currentItem);
              }
            }}
          />
        </DialogBody>
        <DialogFooter>
          <Button id="cancel" variant="outline" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            id="download-file"
            type="submit"
            icon={Download}
            disabled={invalid}
          >
            Download File
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default RenameLongFileName;
