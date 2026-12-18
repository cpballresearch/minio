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
import { Button } from "../../../../../../components/ui/button";
import { cn } from "../../../../../../components/ui/cn";

export interface ObjectAction {
  label: string;
  icon: LucideIcon;
  tooltip: string;
  disabled?: boolean;
  danger?: boolean;
  action: () => void;
}

interface ActionsListProps {
  title: React.ReactNode;
  items: ObjectAction[];
  // Two columns on small screens
  compact?: boolean;
}

const ActionsList = ({ title, items, compact }: ActionsListProps) => (
  <div>
    <h3 className="flex min-h-control items-center gap-2.5 px-4 py-3 pr-14 font-semibold">
      {title}
    </h3>
    <div className={cn("grid px-2 pb-3", compact && "max-lg:grid-cols-2")}>
      {items.map(({ label, icon, tooltip, disabled, danger, action }) => (
        <Button
          key={label}
          variant={danger ? "dangerGhost" : "ghost"}
          icon={icon}
          tooltip={tooltip}
          disabled={disabled}
          onClick={action}
          className="justify-start px-2 text-foreground"
        >
          {label}
        </Button>
      ))}
    </div>
  </div>
);

export default ActionsList;
