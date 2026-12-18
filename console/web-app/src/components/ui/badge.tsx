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
import { cva, VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral: "bg-surface-muted text-foreground-muted",
        primary: "bg-primary-soft text-primary",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

interface BadgeProps extends VariantProps<typeof badgeVariants> {
  dot?: boolean;
  children: React.ReactNode;
}

export const Badge = ({ variant, dot, children }: BadgeProps) => (
  <span className={badgeVariants({ variant })}>
    {dot && (
      <span
        aria-hidden
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
    )}
    <span className="truncate">{children}</span>
  </span>
);

const SHOWN = 4;

export const BadgeList = ({ items }: { items: string[] }) => {
  const hidden = items.slice(SHOWN);
  return (
    <span className="flex flex-wrap gap-1.5">
      {items.slice(0, SHOWN).map((item) => (
        <Badge key={item}>{item}</Badge>
      ))}
      {hidden.length > 0 && (
        <span title={hidden.join(", ")}>
          <Badge>+{hidden.length} more</Badge>
        </span>
      )}
    </span>
  );
};
