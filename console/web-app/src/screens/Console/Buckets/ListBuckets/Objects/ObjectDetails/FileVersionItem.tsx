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
import { DateTime } from "luxon";
import { Download, Eye, RotateCcw, Share2 } from "lucide-react";
import { BucketObject } from "api/consoleApi";
import { niceBytes } from "../../../../../../common/utils";
import { Badge } from "../../../../../../components/ui/badge";
import { IconButton } from "../../../../../../components/ui/button";
import { cn } from "../../../../../../components/ui/cn";
import { Checkbox } from "../../../../../../components/ui/field";

interface IFileVersionItem {
  versionInfo: BucketObject;
  index: number;
  isSelected: boolean;
  checkable: boolean;
  isChecked: boolean;
  onCheck: (versionID: string) => void;
  onShare: (versionInfo: BucketObject) => void;
  onDownload: (versionInfo: BucketObject) => void;
  onRestore: (versionInfo: BucketObject) => void;
  onPreview: (versionInfo: BucketObject) => void;
  globalClick: (versionInfo: BucketObject) => void;
}

const FileVersionItem = ({
  versionInfo,
  isSelected,
  checkable,
  isChecked,
  onCheck,
  onShare,
  onDownload,
  onRestore,
  onPreview,
  globalClick,
  index,
}: IFileVersionItem) => {
  const { version_id = "", is_delete_marker, is_latest } = versionInfo;

  const actions = [
    { label: "Preview", icon: Eye, action: onPreview },
    { label: "Download this version", icon: Download, action: onDownload },
    { label: "Share this version", icon: Share2, action: onShare },
    { label: "Restore this version", icon: RotateCcw, action: onRestore },
  ];

  return (
    <li
      onClick={() => globalClick(versionInfo)}
      className={cn(
        "flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-3 transition-colors",
        isSelected ? "bg-primary-soft" : "hover:bg-surface-muted/60",
      )}
    >
      {checkable && (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox
            id={`select-${version_id}`}
            label={`Select version ${index}`}
            hideLabel
            checked={isChecked}
            disabled={is_delete_marker}
            onChange={() => onCheck(version_id)}
          />
        </span>
      )}
      <div className="min-w-0 flex-1 basis-52">
        <div className="flex flex-wrap items-center gap-2">
          {/* The click goes up to the row */}
          <button
            type="button"
            aria-pressed={isSelected}
            className="rounded-sm font-semibold"
          >
            Version {index}
          </button>
          {is_delete_marker ? (
            <Badge variant="danger">Deleted</Badge>
          ) : is_latest ? (
            <Badge variant="success">Current version</Badge>
          ) : (
            version_id === "null" && <Badge>Null version</Badge>
          )}
        </div>
        <p className="text-foreground-muted">
          {versionInfo.last_modified
            ? DateTime.fromISO(versionInfo.last_modified).toFormat(
                "ccc, LLL dd yyyy HH:mm:ss (ZZZZ)",
              )
            : "-"}
          {" · "}
          {niceBytes(`${versionInfo.size || "0"}`)}
        </p>
        <p
          className="truncate text-xs text-foreground-muted"
          title={version_id}
        >
          ID: {version_id === "null" ? "-" : version_id}
        </p>
      </div>
      <div className="flex" onClick={(e) => e.stopPropagation()}>
        {actions.map(({ label, icon, action }) => (
          <IconButton
            key={label}
            label={label}
            icon={icon}
            disabled={is_delete_marker}
            onClick={() => action(versionInfo)}
          />
        ))}
      </div>
    </li>
  );
};

export default FileVersionItem;
