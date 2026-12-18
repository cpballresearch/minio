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
  Ban,
  CircleAlert,
  CircleCheck,
  Download,
  Upload,
  X,
} from "lucide-react";
import { IFileItem } from "../../ObjectBrowser/types";
import { callForObjectID } from "../../ObjectBrowser/transferManager";
import { Button } from "../../../../components/ui/button";
import { cn } from "../../../../components/ui/cn";
import { Progress } from "../../../../components/ui/progress";

interface IObjectHandled {
  objectToDisplay: IFileItem;
  deleteFromList: (instanceID: string) => void;
}

const statusOf = (item: IFileItem) => {
  const name = item.type === "download" ? "Download" : "Upload";
  if (item.cancelled) {
    return { text: "Cancelled", icon: Ban, color: "text-foreground-muted" };
  }
  if (item.failed) {
    return {
      text: `Error: ${item.errorMessage || "unknown"}`,
      icon: CircleAlert,
      color: "text-danger",
    };
  }
  if (item.done) {
    return {
      text: `${name} finished`,
      icon: CircleCheck,
      color: "text-success",
    };
  }
  return {
    text: item.waitingForFile
      ? `${name} is starting`
      : `${Math.round(item.percentage)}%`,
    icon: item.type === "download" ? Download : Upload,
    color: "text-primary",
  };
};

const ObjectHandled = ({ objectToDisplay, deleteFromList }: IObjectHandled) => {
  const item = objectToDisplay;
  const name = `${item.prefix}`;
  const { text, icon: Icon, color } = statusOf(item);
  const waiting = item.waitingForFile && !item.done && !item.cancelled;
  const finished = item.done && !item.failed && !item.cancelled;

  return (
    <div className="flex h-full items-start gap-3 border-b py-3 pl-4 pr-1">
      <Icon aria-hidden className={cn("mt-0.5 h-4 w-4", color)} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium" title={name}>
          {name}
        </p>
        <p className="truncate text-xs text-foreground-muted">
          Bucket: {item.bucketName}
        </p>
        <p
          title={text}
          className={cn(
            "truncate text-xs text-foreground-muted",
            item.failed && color,
          )}
        >
          {text}
        </p>
        <Progress
          className="mt-1.5"
          label={`Progress of ${name}`}
          value={waiting ? undefined : finished ? 100 : item.percentage}
          variant={
            item.failed && !item.cancelled
              ? "danger"
              : finished
                ? "success"
                : "primary"
          }
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        icon={X}
        aria-label={
          item.done ? `Remove ${name} from the list` : `Cancel ${name}`
        }
        onClick={() => {
          if (!item.done) {
            callForObjectID(item.ID)?.abort();
          } else {
            deleteFromList(item.instanceID);
          }
        }}
      />
    </div>
  );
};

export default ObjectHandled;
