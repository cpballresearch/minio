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
import * as Menu from "@radix-ui/react-dropdown-menu";
import { LucideIcon } from "lucide-react";

interface MenuOption {
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  onSelect: () => void;
}

interface DropdownMenuProps {
  children: React.ReactElement; // the button that opens the menu
  options: MenuOption[];
}

export const DropdownMenu = ({ children, options }: DropdownMenuProps) => (
  <Menu.Root modal={false}>
    <Menu.Trigger asChild>{children}</Menu.Trigger>
    <Menu.Portal>
      <Menu.Content
        align="end"
        sideOffset={4}
        collisionPadding={8}
        className="z-[1200] min-w-[12rem] rounded-md border bg-surface p-1 shadow-md motion-safe:animate-fade-in"
      >
        {options.map(({ label, icon: Icon, disabled, onSelect }) => (
          <Menu.Item
            key={label}
            disabled={disabled}
            onSelect={onSelect}
            className="flex min-h-control cursor-pointer select-none items-center gap-2.5 rounded-sm px-3 !outline-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-surface-muted data-[disabled]:opacity-50"
          >
            {Icon && (
              <Icon aria-hidden className="h-4 w-4 text-foreground-muted" />
            )}
            {label}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>
);
