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
import { cn } from "./cn";

interface ProgressProps {
  label: string;
  value?: number; // 0 to 100, leave out when the amount is not known
  variant?: "primary" | "success" | "danger";
  className?: string;
}

const COLORS = {
  primary: "bg-primary",
  success: "bg-success",
  danger: "bg-danger",
};

export const Progress = ({
  label,
  value,
  variant = "primary",
  className,
}: ProgressProps) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={value === undefined ? undefined : Math.round(value)}
    className={cn(
      "h-1.5 w-full overflow-hidden rounded-full bg-surface-muted",
      className,
    )}
  >
    <div
      className={cn(
        "h-full w-full origin-left rounded-full transition-transform",
        COLORS[variant],
        value === undefined && "motion-safe:animate-pulse",
      )}
      style={
        value === undefined
          ? undefined
          : { transform: `scaleX(${Math.min(Math.max(value, 0), 100) / 100})` }
      }
    />
  </div>
);
