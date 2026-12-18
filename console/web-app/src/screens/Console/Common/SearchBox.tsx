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
import { Search } from "lucide-react";

interface SearchBoxProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  autoFocus?: boolean;
}

const SearchBox = ({
  placeholder,
  onChange,
  value,
  id = "search-resource",
  autoFocus,
}: SearchBoxProps) => (
  <div className="relative w-full">
    <Search
      aria-hidden
      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted"
    />
    <input
      id={id}
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      autoFocus={autoFocus}
      autoComplete="off"
      onChange={(e) => onChange(e.target.value)}
      className="h-control w-full rounded-md border border-border-control bg-surface pl-9 pr-3 text-base text-foreground placeholder:text-foreground-muted md:text-sm"
    />
  </div>
);

export default SearchBox;
