// This file is part of MinIO Console Server
// Copyright (c) 2025 MinIO, Inc.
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

import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Package, Search } from "lucide-react";
import { AppState, useAppDispatch } from "../../../../store";
import { Bucket } from "../../../../api/consoleApi";
import { menuOpen, setFilterBucket } from "../../../../systemSlice";
import VirtualizedList from "../../Common/VirtualizedList/VirtualizedList";
import SearchBox from "../../Common/SearchBox";
import MenuItem from "../MenuItem";

interface BucketsListingProps {
  buckets: Bucket[];
  collapsed: boolean;
}

const BucketsListing = ({ buckets, collapsed }: BucketsListingProps) => {
  const dispatch = useAppDispatch();

  const filter = useSelector(
    (state: AppState) => state.system.filterBucketList,
  );
  const [focusFilter, setFocusFilter] = useState<boolean>(false);

  if (buckets.length === 0) {
    return <div className="flex-1" />;
  }

  const shown = buckets.filter((b) =>
    b.name.includes(filter.trim().toLowerCase()),
  );

  return (
    <div className="flex min-h-[10rem] flex-1 flex-col gap-2 border-t pt-3">
      {collapsed ? (
        <MenuItem
          id="filter-buckets-expand"
          icon={Search}
          label="Filter buckets"
          collapsed
          onClick={() => {
            setFocusFilter(true);
            dispatch(menuOpen(true));
          }}
        />
      ) : (
        <>
          <SearchBox
            id="filter-buckets"
            placeholder="Filter buckets"
            value={filter}
            autoFocus={focusFilter}
            onChange={(value) => dispatch(setFilterBucket(value))}
          />
          <h2 className="px-3 pt-1 text-xs font-semibold text-foreground-muted">
            Buckets
          </h2>
        </>
      )}
      {shown.length > 0 ? (
        <div className="relative min-h-0 flex-1">
          <VirtualizedList
            totalItems={shown.length}
            itemHeight={44}
            rowRenderFunction={(index) => (
              <MenuItem
                id={`manageBucket-${shown[index].name}`}
                icon={Package}
                label={shown[index].name}
                collapsed={collapsed}
                to={`/browser/${shown[index].name}`}
              />
            )}
          />
        </div>
      ) : (
        !collapsed && (
          <p className="px-3 text-foreground-muted">
            No bucket matches this filter.
          </p>
        )
      )}
    </div>
  );
};

export default BucketsListing;
