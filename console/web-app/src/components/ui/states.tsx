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
import { LucideIcon } from "lucide-react";
import { CircuitAccent } from "../../common/Circuit";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export const EmptyState = ({
  icon: Icon,
  title,
  action,
  children,
}: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-2 rounded-lg border bg-surface px-card py-12 text-center">
    <div className="relative">
      <Icon aria-hidden className="h-8 w-8 text-foreground-muted" />
      <CircuitAccent />
    </div>
    <h2 className="text-base font-semibold">{title}</h2>
    {children && <p className="max-w-sm text-foreground-muted">{children}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export const ListSkeleton = ({ label }: { label: string }) => (
  <div
    role="status"
    className="divide-y divide-border rounded-lg border bg-surface"
  >
    <span className="sr-only">{label}</span>
    {[0, 1, 2, 3].map((row) => (
      <div
        key={row}
        className="flex gap-6 px-card py-5 motion-safe:animate-pulse"
      >
        <div className="h-4 w-1/3 rounded-sm bg-surface-muted" />
        <div className="h-4 flex-1 rounded-sm bg-surface-muted" />
      </div>
    ))}
  </div>
);
