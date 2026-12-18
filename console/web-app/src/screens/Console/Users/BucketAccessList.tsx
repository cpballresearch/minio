// This file is part of MinIO Console Server
// Copyright (c) 2022 MinIO, Inc.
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
import { BucketGrant } from "../../../api/consoleApi";
import { RadioGroup } from "../../../components/ui/field";

export type AccessLevel = "none" | BucketGrant["access"];

const ACCESS_OPTIONS: { value: AccessLevel; label: string }[] = [
  { value: "none", label: "None" },
  { value: "view", label: "View" },
  { value: "edit", label: "Edit" },
];

interface IBucketAccessList {
  names: string[];
  access: Record<string, AccessLevel>;
  onChange: (access: Record<string, AccessLevel>) => void;
}

const BucketAccessList = ({ names, access, onChange }: IBucketAccessList) => (
  <div className="flex flex-col gap-2">
    <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border">
      {names.map((name) => (
        <li key={name} className="px-3 py-2">
          <RadioGroup
            inline
            name={`access-${name}`}
            label={name}
            options={ACCESS_OPTIONS}
            value={access[name] || "none"}
            onChange={(level) => onChange({ ...access, [name]: level })}
          />
        </li>
      ))}
    </ul>
    <p className="text-xs text-foreground-muted">
      <strong>View:</strong> list and download files. <strong>Edit:</strong>{" "}
      also upload and delete files.
    </p>
  </div>
);

export default BucketAccessList;
