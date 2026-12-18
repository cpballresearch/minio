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

export const Table = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-hidden rounded-lg border bg-surface shadow-sm">
    <table className="w-full text-left">{children}</table>
  </div>
);

export const Th = ({
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    scope="col"
    className={cn(
      "bg-surface-muted px-4 py-2.5 text-xs font-semibold text-foreground-muted",
      className,
    )}
    {...props}
  />
);

export const Tr = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr
    className={cn(
      "border-t transition-colors hover:bg-surface-muted/50",
      className,
    )}
    {...props}
  />
);

export const Td = ({
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn("px-4 py-2 align-middle", className)} {...props} />
);
