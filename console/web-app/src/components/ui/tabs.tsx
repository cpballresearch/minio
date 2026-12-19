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
import * as TabsPrimitive from "@radix-ui/react-tabs";

interface TabsProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  tabs: { id: string; label: string; content: React.ReactNode }[];
}

export const Tabs = ({ label, value, onChange, tabs }: TabsProps) => (
  <TabsPrimitive.Root
    value={value}
    onValueChange={onChange}
    className="flex min-h-0 flex-col"
  >
    <TabsPrimitive.List
      aria-label={label}
      className="flex shrink-0 flex-wrap gap-x-1 border-b px-2"
    >
      {tabs.map((tab) => (
        <TabsPrimitive.Trigger
          key={tab.id}
          value={tab.id}
          className="-mb-px h-control whitespace-nowrap border-b-2 border-transparent px-3 text-foreground-muted hover:text-foreground data-[state=active]:border-primary data-[state=active]:font-semibold data-[state=active]:text-primary"
        >
          {tab.label}
        </TabsPrimitive.Trigger>
      ))}
    </TabsPrimitive.List>
    {tabs.map((tab) => (
      <TabsPrimitive.Content
        key={tab.id}
        value={tab.id}
        className="min-h-0 overflow-y-auto"
      >
        {tab.content}
      </TabsPrimitive.Content>
    ))}
  </TabsPrimitive.Root>
);
