// This file is part of MinIO Console Server
// Copyright (c) 2023 MinIO, Inc.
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
import { ArrowDownUp } from "lucide-react";
import { useSelector } from "react-redux";
import { IconButton } from "../../../../components/ui/button";
import { toggleList } from "../../ObjectBrowser/objectBrowserSlice";
import { AppState, useAppDispatch } from "../../../../store";

const ObjectManagerButton = () => {
  const dispatch = useAppDispatch();
  const { objectsToManage, newItems, managerOpen } = useSelector(
    (state: AppState) => state.objectBrowser.objectManager,
  );

  if (!objectsToManage?.length) {
    return null;
  }
  return (
    <span className="relative">
      <IconButton
        id="object-manager-toggle"
        icon={ArrowDownUp}
        label="Downloads and uploads"
        aria-expanded={managerOpen}
        onClick={() => dispatch(toggleList())}
      />
      {newItems && (
        <span
          role="status"
          className="pointer-events-none absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-primary"
        >
          <span className="sr-only">New transfers</span>
        </span>
      )}
    </span>
  );
};

export default ObjectManagerButton;
