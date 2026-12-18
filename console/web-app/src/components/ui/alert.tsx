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
import { CircleAlert, TriangleAlert } from "lucide-react";
import { cn } from "./cn";

interface AlertProps {
  variant: "danger" | "warning";
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const Alert = ({ variant, title, action, children }: AlertProps) => {
  const danger = variant === "danger";
  const Icon = danger ? CircleAlert : TriangleAlert;
  return (
    <div
      role={danger ? "alert" : undefined}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-md p-3",
        danger ? "bg-danger-soft" : "bg-warning-soft",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "h-5 w-5 self-start",
          danger ? "text-danger" : "text-warning",
        )}
      />
      <div className="min-w-0 flex-1 basis-40 break-words">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  );
};
