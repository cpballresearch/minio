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

import React from "react";
import {
  BookOpen,
  Database,
  File,
  FileArchive,
  FileCode,
  FileCog,
  FileImage,
  FileLock,
  FileMusic,
  FileSpreadsheet,
  FileText,
  FileType,
  FileVideo,
  Folder,
  LucideIcon,
  Presentation,
} from "lucide-react";
import { cn } from "../../../../../../components/ui/cn";

const EXTENSIONS: [LucideIcon, string][] = [
  [FileVideo, "mp4 mov avi mpeg mpg mkv webm"],
  [FileMusic, "mp3 m4a aac wav flac ogg"],
  [Presentation, "ppt pptx"],
  [FileSpreadsheet, "xls xlsx csv"],
  [FileLock, "cer crt pem"],
  [FileCode, "html xml css py go php cpp h java js jsx ts tsx json sh"],
  [FileCog, "cfg yaml yml toml ini conf"],
  [Database, "sql db sqlite"],
  [FileType, "ttf otf"],
  [FileText, "pdf doc docx txt rtf md log"],
  [FileArchive, "zip rar tar gz tgz 7z"],
  [BookOpen, "epub mobi azw azw3"],
  [FileImage, "jpeg jpg gif tiff png heic dng svg webp bmp ico"],
];

const ICONS = Object.fromEntries(
  EXTENSIONS.flatMap(([icon, list]) =>
    list.split(" ").map((extension) => [extension, icon]),
  ),
);

interface FileIconProps {
  name: string; // a name that ends with "/" is a folder
  className?: string;
}

export const FileIcon = ({ name, className }: FileIconProps) => {
  const folder = name.endsWith("/");
  const Icon = folder
    ? Folder
    : ICONS[name.split(".").pop()!.toLowerCase()] || File;
  return (
    <Icon
      aria-hidden
      className={cn(
        "h-5 w-5 shrink-0",
        folder ? "fill-primary-soft text-primary" : "text-foreground-muted",
        className,
      )}
    />
  );
};

export const sanitizeFilePath = (filePath: string) => {
  // Replace `./` at the start of the path or preceded by `/` - happens when drag drop upload of files (not folders !) in chrome
  return filePath.replace(/(^|\/)\.\//g, "/");
};
