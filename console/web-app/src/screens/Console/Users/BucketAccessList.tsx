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

import React, { Fragment } from "react";
import { Box, RadioGroup } from "mds";
import { BucketGrant } from "../../../api/consoleApi";

export type AccessLevel = "none" | BucketGrant["access"];

const ACCESS_OPTIONS = [
  { value: "none", label: "None" },
  { value: "view", label: "View" },
  { value: "edit", label: "Edit" },
];

interface IBucketAccessList {
  names: string[];
  access: Record<string, AccessLevel>;
  onChange: (access: Record<string, AccessLevel>) => void;
}

// One row per name (a bucket or a user), each with its own access level
const BucketAccessList = ({ names, access, onChange }: IBucketAccessList) => (
  <Fragment>
    <Box sx={{ maxHeight: 260, overflowY: "auto" }}>
      {names.map((name) => (
        <Box
          key={name}
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
            padding: "6px 4px",
          }}
        >
          <Box sx={{ flex: "1 1 150px", overflowWrap: "anywhere" }}>{name}</Box>
          <Box role="group" aria-label={`Access: ${name}`}>
            <RadioGroup
              id={`access-${name}`}
              name={`access-${name}`}
              selectorOptions={ACCESS_OPTIONS}
              currentValue={access[name] || "none"}
              onChange={(e) =>
                onChange({ ...access, [name]: e.target.value as AccessLevel })
              }
            />
          </Box>
        </Box>
      ))}
    </Box>
    <Box sx={{ fontSize: 12, marginTop: 8 }}>
      <strong>View:</strong> list and download files. <strong>Edit:</strong>{" "}
      also upload and delete files.
    </Box>
  </Fragment>
);

export default BucketAccessList;
