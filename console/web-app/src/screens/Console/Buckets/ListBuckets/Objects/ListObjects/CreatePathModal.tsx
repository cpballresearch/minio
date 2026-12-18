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
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { AppState } from "../../../../../../store";
import { Button } from "../../../../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../../../../components/ui/dialog";
import { Input } from "../../../../../../components/ui/field";

interface ICreatePath {
  modalOpen: boolean;
  bucketName: string;
  folderName: string;
  onClose: () => any;
  limitedSubPath?: boolean;
}

const CreatePathModal = ({
  modalOpen,
  bucketName,
  onClose,
  limitedSubPath,
}: ICreatePath) => {
  const navigate = useNavigate();
  const [pathUrl, setPathUrl] = useState<string>("");
  const [error, setError] = useState<string>("");

  const records = useSelector((state: AppState) => state.objectBrowser.records);
  const simplePath = useSelector(
    (state: AppState) => state.objectBrowser.simplePath,
  );

  const parent = (simplePath || "").replace(/^\/+|\/+$/g, "");
  const folderPath = parent ? `${parent}/` : "";
  const cleanPath = pathUrl
    .split("/")
    .filter((part) => part.trim() !== "")
    .join("/");

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    // The dialog is inside the file list, which must not get this event
    e.stopPropagation();

    if (records.some(({ name }) => name === folderPath + cleanPath)) {
      setError("Folder cannot have the same name as an existing file");
      return;
    }

    navigate(
      `/browser/${encodeURIComponent(bucketName)}/${encodeURIComponent(
        `${folderPath}${cleanPath}/`,
      )}`,
    );
    onClose();
  };

  if (!modalOpen) {
    return null;
  }

  return (
    <Dialog title="New folder" onClose={onClose}>
      <form noValidate onSubmit={create} className="contents">
        <DialogBody>
          <p className="[overflow-wrap:anywhere]">
            <span className="text-foreground-muted">Inside: </span>
            {bucketName}/{folderPath}
          </p>
          <Input
            id="folderPath"
            label="Folder name"
            hint={
              limitedSubPath
                ? "You may only have write access on a limited set of subpaths within this path. Please carefully review your User permissions to understand the paths to which you may write."
                : "The folder is saved when you upload a file to it. Use / to make folders inside folders."
            }
            error={error}
            autoFocus
            autoComplete="off"
            value={pathUrl}
            onChange={(e) => {
              setPathUrl(e.target.value);
              setError("");
            }}
          />
        </DialogBody>
        <DialogFooter>
          <Button id="cancel" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button id="create" type="submit" disabled={!cleanPath}>
            Create
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default CreatePathModal;
