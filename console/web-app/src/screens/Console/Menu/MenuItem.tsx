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
import { NavLink } from "react-router-dom";
import { LucideIcon } from "lucide-react";
import { cn } from "../../../components/ui/cn";
import { Tooltip } from "../../../components/ui/tooltip";

interface MenuItemProps {
  id?: string;
  icon: LucideIcon;
  label: string;
  collapsed: boolean;
  badge?: string; // what the red dot means
  to?: string; // page in this app
  href?: string; // other site
  onClick?: () => void;
}

const MenuItem = ({
  id,
  icon: Icon,
  label,
  collapsed,
  badge,
  to,
  href,
  onClick,
}: MenuItemProps) => {
  const className = cn(
    "flex h-control w-full shrink-0 items-center gap-3 rounded-md px-3 text-left font-medium text-foreground-muted no-underline transition-colors hover:bg-surface-muted hover:text-foreground aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary",
    collapsed && "justify-center px-0",
  );
  const content = (
    <>
      <span className="relative">
        <Icon aria-hidden className="h-[18px] w-[18px]" />
        {badge && (
          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-danger" />
        )}
      </span>
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>
        {label}
        {badge && <span className="sr-only"> ({badge})</span>}
      </span>
    </>
  );
  const item = to ? (
    <NavLink id={id} to={to} className={className}>
      {content}
    </NavLink>
  ) : href ? (
    <a id={id} href={href} target="_blank" rel="noopener" className={className}>
      {content}
    </a>
  ) : (
    <button id={id} type="button" className={className} onClick={onClick}>
      {content}
    </button>
  );
  return collapsed ? (
    <Tooltip content={label} side="right">
      {item}
    </Tooltip>
  ) : (
    item
  );
};

export default MenuItem;
