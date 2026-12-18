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

interface DetailListProps {
  title: string;
  items: [string, React.ReactNode][];
}

const DetailList = ({ title, items }: DetailListProps) => (
  <div className="border-t px-4 py-4">
    <h3 className="mb-3 font-semibold">{title}</h3>
    <dl className="flex flex-col gap-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-foreground-muted">{label}</dt>
          <dd className="max-h-44 overflow-y-auto [overflow-wrap:anywhere]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

export default DetailList;
