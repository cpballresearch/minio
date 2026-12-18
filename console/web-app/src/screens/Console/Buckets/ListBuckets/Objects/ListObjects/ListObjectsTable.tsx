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

import React, { useMemo, useState } from "react";
import { DateTime } from "luxon";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  FolderOpen,
  Lock,
  SearchX,
  WifiOff,
} from "lucide-react";
import { BucketObject } from "api/consoleApi";
import { AppState, useAppDispatch } from "../../../../../../store";
import { hasPermission } from "../../../../../../common/SecureComponent";
import {
  IAM_SCOPES,
  permissionTooltipHelper,
} from "../../../../../../common/SecureComponent/permissions";
import { niceBytes, replaceUnicodeChar } from "../../../../../../common/utils";
import { Badge } from "../../../../../../components/ui/badge";
import { Button } from "../../../../../../components/ui/button";
import { cn } from "../../../../../../components/ui/cn";
import { Checkbox } from "../../../../../../components/ui/field";
import {
  EmptyState,
  ListSkeleton,
} from "../../../../../../components/ui/states";
import useWindowWidth from "../../../../Common/Hooks/useWindowWidth";
import VirtualizedList from "../../../../Common/VirtualizedList/VirtualizedList";
import {
  resetMessages,
  setLoadingVersions,
  setObjectDetailsView,
  setReloadObjectsList,
  setSelectedObjects,
  setSelectedObjectView,
} from "../../../../ObjectBrowser/objectBrowserSlice";
import { downloadObject } from "../../../../ObjectBrowser/utils";
import { sortListObjects } from "../utils";
import { BucketObjectItem } from "./types";
import { FileIcon } from "./utils";

const isFolder = (object: BucketObjectItem) => object.name.endsWith("/");

const objectDate = ({ last_modified }: BucketObjectItem) => {
  const date = DateTime.fromISO(last_modified);
  return date.hasSame(DateTime.now(), "day")
    ? `Today, ${date.toFormat("HH:mm")}`
    : date.toFormat("dd LLL yyyy, HH:mm");
};

const COLUMNS = [
  { key: "name", label: "Name", className: "min-w-0 flex-1" },
  { key: "last_modified", label: "Last modified", className: "w-44" },
  { key: "size", label: "Size", className: "w-24" },
];

const ListObjectsTable = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const bucketName = useParams().bucketName || "";
  const windowWidth = useWindowWidth();

  const [sort, setSort] = useState({ key: "name", ascending: true });

  const {
    objectDetailsOpen: detailsOpen,
    requestInProgress,
    records,
    searchObjects,
    selectedObjects,
    connectionError,
    rewind: { rewindEnabled },
  } = useSelector((state: AppState) => state.objectBrowser);
  const anonymousMode = useSelector(
    (state: AppState) => state.system.anonymousMode,
  );

  const canList =
    anonymousMode ||
    hasPermission(bucketName, [
      IAM_SCOPES.S3_LIST_BUCKET,
      IAM_SCOPES.S3_ALL_LIST_BUCKET,
    ]);

  const payload = useMemo(() => {
    const filter = searchObjects.toLowerCase();
    const sorted = records
      .filter((item) => item.name.toLowerCase().includes(filter))
      .sort(sortListObjects(sort.key));
    if (!sort.ascending) {
      sorted.reverse();
    }
    // Folders stay on top whatever the sort order is
    return [
      ...sorted.filter(isFolder),
      ...sorted.filter((item) => !isFolder(item)),
    ];
  }, [records, searchObjects, sort]);

  const selected = useMemo(() => new Set(selectedObjects), [selectedObjects]);

  // Date and size move under the name when there is no room for columns
  // From 1024 px the details are beside the list and take some of its width
  const compact =
    windowWidth < 700 ||
    (detailsOpen && windowWidth >= 1024 && windowWidth < 1280);

  const openPath = (object: BucketObject) => {
    const name = object.name || "";

    if (anonymousMode && !name.endsWith("/")) {
      downloadObject(dispatch, bucketName, name, object);
      return;
    }
    dispatch(setSelectedObjects([]));

    navigate(
      `/browser/${encodeURIComponent(bucketName)}${
        name ? `/${encodeURIComponent(name)}` : ""
      }`,
    );

    if (!anonymousMode) {
      dispatch(setObjectDetailsView(true));
      dispatch(setLoadingVersions(true));
    }
    dispatch(setSelectedObjectView(name));
  };

  const select = (names: string[]) => {
    dispatch(setSelectedObjects(names));
    dispatch(setSelectedObjectView(null));
  };

  const allSelected =
    payload.length > 0 && selectedObjects.length === payload.length;

  const reload = () => {
    dispatch(resetMessages());
    dispatch(setReloadObjectsList(true));
  };

  const renderRow = (index: number) => {
    const object = payload[index];
    const folder = isFolder(object);
    const name = replaceUnicodeChar(
      object.name.replace(/\/$/, "").split("/").pop() || "/",
    );
    const size = folder ? "" : niceBytes(String(object.size || 0));
    const date = folder ? "" : objectDate(object);
    return (
      <div
        role="row"
        aria-rowindex={index + 2}
        onClick={() => openPath(object)}
        className={cn(
          "flex h-full cursor-pointer items-center gap-3 border-b px-4 transition-colors hover:bg-surface-muted/60",
          selected.has(object.name) && "bg-primary-soft",
        )}
      >
        {!anonymousMode && (
          <div role="cell" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              label={`Select ${name}`}
              hideLabel
              value={object.name}
              checked={selected.has(object.name)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...selectedObjects, object.name]
                    : selectedObjects.filter((item) => item !== object.name),
                )
              }
            />
          </div>
        )}
        <div
          role="cell"
          className={cn(
            COLUMNS[0].className,
            "flex items-center gap-3",
            object.delete_flag && "opacity-80",
          )}
        >
          <FileIcon name={object.name} />
          <div className="min-w-0">
            {/* The click goes up to the row */}
            <button
              type="button"
              title={name}
              className={cn(
                "block max-w-full truncate whitespace-pre rounded-sm text-left font-medium",
                object.delete_flag && "line-through",
              )}
            >
              {name}
            </button>
            {compact && !folder && (
              <span className="block truncate text-xs text-foreground-muted">
                {size} · {date}
              </span>
            )}
          </div>
          {object.delete_flag && <Badge variant="danger">Deleted</Badge>}
        </div>
        {!compact && (
          <>
            <div
              role="cell"
              className={cn(COLUMNS[1].className, "text-foreground-muted")}
            >
              {date}
            </div>
            <div
              role="cell"
              className={cn(COLUMNS[2].className, "text-foreground-muted")}
            >
              {size || "-"}
            </div>
          </>
        )}
      </div>
    );
  };

  if (requestInProgress) {
    return (
      <div className="p-4">
        <ListSkeleton label="Loading files" />
      </div>
    );
  }

  if (connectionError || payload.length === 0) {
    return (
      <div className="p-4">
        {connectionError ? (
          <EmptyState
            icon={WifiOff}
            title="Could not load the files"
            action={
              <Button variant="outline" onClick={reload}>
                Try again
              </Button>
            }
          >
            Objects List unavailable. Please review your WebSockets
            configuration and try again
          </EmptyState>
        ) : !canList ? (
          <EmptyState icon={Lock} title="You cannot see these files">
            {permissionTooltipHelper(
              [IAM_SCOPES.S3_LIST_BUCKET, IAM_SCOPES.S3_ALL_LIST_BUCKET],
              "view Objects in this bucket",
            )}
          </EmptyState>
        ) : searchObjects ? (
          <EmptyState
            icon={SearchX}
            title={`No files match "${searchObjects}"`}
          />
        ) : (
          <EmptyState icon={FolderOpen} title="This folder is empty">
            {rewindEnabled
              ? undefined
              : "Drag files here or use the Upload button."}
          </EmptyState>
        )}
      </div>
    );
  }

  return (
    <div
      id="objects-table"
      role="table"
      aria-label="Files"
      aria-rowcount={payload.length + 1}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div
        role="row"
        aria-rowindex={1}
        className="flex items-center gap-3 overflow-hidden border-b bg-surface-muted px-4 [scrollbar-gutter:stable]"
      >
        {!anonymousMode && (
          <div role="columnheader">
            <Checkbox
              id="select-all-objects"
              label="Select all files"
              hideLabel
              checked={allSelected}
              indeterminate={selectedObjects.length > 0 && !allSelected}
              onChange={() =>
                select(allSelected ? [] : payload.map((item) => item.name))
              }
            />
          </div>
        )}
        {COLUMNS.map(({ key, label, className }) => {
          const active = sort.key === key;
          const Arrow = sort.ascending ? ArrowUp : ArrowDown;
          return (
            <div
              key={key}
              role="columnheader"
              aria-sort={
                active ? (sort.ascending ? "ascending" : "descending") : "none"
              }
              className={compact && key !== "name" ? undefined : className}
            >
              <button
                type="button"
                id={`sort-${key}`}
                title={`Sort by ${label.toLowerCase()}`}
                onClick={() =>
                  setSort({ key, ascending: active ? !sort.ascending : true })
                }
                className={cn(
                  "flex h-control items-center gap-1 whitespace-nowrap rounded-sm text-xs font-semibold hover:text-foreground",
                  active ? "text-foreground" : "text-foreground-muted",
                )}
              >
                {label}
                <Arrow
                  aria-hidden
                  className={cn("h-3.5 w-3.5", !active && "invisible")}
                />
              </button>
            </div>
          );
        })}
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualizedList
          rowRenderFunction={renderRow}
          totalItems={payload.length}
          itemHeight={compact ? 60 : 48}
        />
      </div>
    </div>
  );
};

export default ListObjectsTable;
