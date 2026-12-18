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
import { useSelector } from "react-redux";
import { ListX, X } from "lucide-react";
import { AppState, useAppDispatch } from "../../../../store";
import { IconButton } from "../../../../components/ui/button";
import ObjectHandled from "./ObjectHandled";
import {
  cleanList,
  deleteFromList,
  toggleList,
} from "../../ObjectBrowser/objectBrowserSlice";
import VirtualizedList from "../VirtualizedList/VirtualizedList";

const ROW_HEIGHT = 104;

const ObjectManager = () => {
  const dispatch = useAppDispatch();
  const { objectsToManage: objects, managerOpen } = useSelector(
    (state: AppState) => state.objectBrowser.objectManager,
  );

  if (!managerOpen) {
    return null;
  }
  return (
    <div
      role="region"
      aria-label="Downloads and uploads"
      className="fixed inset-x-3 top-[4.5rem] z-[1000] flex flex-col overflow-hidden rounded-lg border bg-surface shadow-lg motion-safe:animate-fade-in sm:left-auto sm:w-[26rem]"
    >
      <div className="flex items-center border-b py-1 pl-4 pr-1">
        <h2 className="flex-1 text-base font-semibold">
          Downloads and uploads
        </h2>
        <IconButton
          icon={ListX}
          label="Clear finished"
          onClick={() => dispatch(cleanList())}
        />
        <IconButton
          icon={X}
          label="Close"
          onClick={() => dispatch(toggleList())}
        />
      </div>
      {objects.length === 0 && (
        <p className="p-4 text-foreground-muted">No downloads or uploads.</p>
      )}
      <div
        className="relative"
        style={{ height: `min(${objects.length * ROW_HEIGHT}px, 60dvh)` }}
      >
        <VirtualizedList
          rowRenderFunction={(index) => (
            <ObjectHandled
              objectToDisplay={objects[index]}
              deleteFromList={(instanceID) =>
                dispatch(deleteFromList(instanceID))
              }
            />
          )}
          totalItems={objects.length}
          itemHeight={ROW_HEIGHT}
        />
      </div>
    </div>
  );
};

export default ObjectManager;
