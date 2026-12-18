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

import React from "react";
import { useSelector } from "react-redux";
import { FileUp, FolderUp, Upload } from "lucide-react";
import {
  IAM_SCOPES,
  permissionTooltipHelper,
} from "../../../../common/SecureComponent/permissions";
import { hasPermission } from "../../../../common/SecureComponent";
import { AppState } from "../../../../store";
import { Button } from "../../../../components/ui/button";
import { DropdownMenu } from "../../../../components/ui/dropdown-menu";
import { getSessionGrantsWildCard } from "./UploadPermissionUtils";

interface IUploadFilesButton {
  uploadPath: string;
  bucketName: string;
  onUploadFile: () => void;
  onUploadFolder: () => void;
}

const putObjectPermScopes = [
  IAM_SCOPES.S3_PUT_OBJECT,
  IAM_SCOPES.S3_PUT_ACTIONS,
];

const UploadFilesButton = ({
  uploadPath,
  bucketName,
  onUploadFile,
  onUploadFolder,
}: IUploadFilesButton) => {
  const anonymousMode = useSelector(
    (state: AppState) => state.system.anonymousMode,
  );
  const sessionGrants = useSelector((state: AppState) =>
    state.console.session ? state.console.session.permissions || {} : {},
  );

  const sessionGrantWildCards = getSessionGrantsWildCard(
    sessionGrants,
    uploadPath,
    putObjectPermScopes,
  );

  const uploadObjectAllowed =
    hasPermission(
      [uploadPath, ...sessionGrantWildCards],
      putObjectPermScopes,
    ) || anonymousMode;

  const uploadFolderAllowed = hasPermission(
    [bucketName, ...sessionGrantWildCards],
    putObjectPermScopes,
    false,
    true,
  );

  const uploadEnabled = uploadObjectAllowed || uploadFolderAllowed;

  return (
    <DropdownMenu
      options={[
        {
          label: "Upload File",
          icon: FileUp,
          disabled: !uploadObjectAllowed,
          onSelect: onUploadFile,
        },
        {
          label: "Upload Folder",
          icon: FolderUp,
          disabled: !uploadFolderAllowed,
          onSelect: onUploadFolder,
        },
      ]}
    >
      <Button
        id="upload-main"
        icon={Upload}
        disabled={!uploadEnabled}
        tooltip={
          uploadEnabled
            ? undefined
            : permissionTooltipHelper(
                putObjectPermScopes,
                "upload files to this bucket",
              )
        }
      >
        Upload
      </Button>
    </DropdownMenu>
  );
};

export default UploadFilesButton;
