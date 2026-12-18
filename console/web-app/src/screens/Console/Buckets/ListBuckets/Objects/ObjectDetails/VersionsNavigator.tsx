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

import React, { Fragment, useEffect, useState } from "react";
import get from "lodash/get";
import { useSelector } from "react-redux";
import { History, Layers, ListChecks, SearchX, Trash2 } from "lucide-react";
import { Alert } from "../../../../../../components/ui/alert";
import { Button, IconButton } from "../../../../../../components/ui/button";
import { Select } from "../../../../../../components/ui/field";
import {
  EmptyState,
  ListSkeleton,
} from "../../../../../../components/ui/states";
import ShareFile from "./ShareFile";

import { niceBytesInt } from "../../../../../../common/utils";
import RestoreFileVersion from "./RestoreFileVersion";

import { AppState, useAppDispatch } from "../../../../../../store";
import FileVersionItem from "./FileVersionItem";
import PreviewFileModal from "../Preview/PreviewFileModal";
import DeleteNonCurrent from "../ListObjects/DeleteNonCurrent";
import BrowserBreadcrumbs from "../../../../ObjectBrowser/BrowserBreadcrumbs";
import DeleteSelectedVersions from "./DeleteSelectedVersions";
import { selDistSet } from "../../../../../../systemSlice";
import {
  setLoadingObjectInfo,
  setLoadingVersions,
  setSelectedVersion,
} from "../../../../ObjectBrowser/objectBrowserSlice";
import { downloadObject } from "../../../../ObjectBrowser/utils";
import { BucketObject } from "api/consoleApi";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";

interface IVersionsNavigatorProps {
  internalPaths: string;
  bucketName: string;
}

const emptyFile: BucketObject = {
  is_latest: true,
  last_modified: "",
  legal_hold_status: "",
  name: "",
  retention_mode: "",
  retention_until_date: "",
  size: 0,
  tags: {},
  version_id: undefined,
};

const VersionsNavigator = ({
  internalPaths,
  bucketName,
}: IVersionsNavigatorProps) => {
  const dispatch = useAppDispatch();

  const searchVersions = useSelector(
    (state: AppState) => state.objectBrowser.searchVersions,
  );
  const loadingVersions = useSelector(
    (state: AppState) => state.objectBrowser.loadingVersions,
  );
  const selectedVersion = useSelector(
    (state: AppState) => state.objectBrowser.selectedVersion,
  );

  const distributedSetup = useSelector(selDistSet);
  const [loadError, setLoadError] = useState<string>("");
  const [shareFileModalOpen, setShareFileModalOpen] = useState<boolean>(false);
  const [actualInfo, setActualInfo] = useState<BucketObject | null>(null);
  const [objectToShare, setObjectToShare] = useState<BucketObject | null>(null);
  const [versions, setVersions] = useState<BucketObject[]>([]);
  const [moreVersionsThanLimit, setMoreVersionsThanLimit] =
    useState<boolean>(false);
  const [restoreVersionOpen, setRestoreVersionOpen] = useState<boolean>(false);
  const [restoreVersion, setRestoreVersion] = useState<BucketObject | null>(
    null,
  );
  const [sortValue, setSortValue] = useState<string>("date");
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [deleteNonCurrentOpen, setDeleteNonCurrentOpen] =
    useState<boolean>(false);
  const [selectEnabled, setSelectEnabled] = useState<boolean>(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [delSelectedVOpen, setDelSelectedVOpen] = useState<boolean>(false);

  // calculate object name to display
  let objectNameArray: string[] = [];
  if (actualInfo && actualInfo.name) {
    objectNameArray = actualInfo.name.split("/");
  }

  useEffect(() => {
    if (!loadingVersions && !actualInfo && !loadError) {
      dispatch(setLoadingVersions(true));
    }
  }, [loadingVersions, actualInfo, loadError, dispatch]);

  useEffect(() => {
    if (loadingVersions && internalPaths !== "") {
      api.buckets
        .listObjects(bucketName, {
          prefix: internalPaths,
          with_versions: distributedSetup,
          limit: 21,
        })
        .then((res) => {
          const result: BucketObject[] = get(res.data, "objects", []) || [];
          setLoadError("");

          setMoreVersionsThanLimit(result.length > 20);
          result.splice(20);

          // Filter the results prefixes as API can return more files than expected.
          const filteredPrefixes = result.filter(
            (item: BucketObject) => item.name === internalPaths,
          );

          if (distributedSetup) {
            setActualInfo(
              filteredPrefixes.find((el: BucketObject) => el.is_latest) ||
                emptyFile,
            );
            setVersions(filteredPrefixes);
          } else {
            setActualInfo(filteredPrefixes[0] || emptyFile);
            setVersions([]);
          }

          dispatch(setLoadingVersions(false));
        })
        .catch((err) => {
          setLoadError(errorText(errorToHandler(err.error)));
          dispatch(setLoadingVersions(false));
        });
    }
  }, [loadingVersions, bucketName, internalPaths, dispatch, distributedSetup]);

  const shareObject = () => {
    setShareFileModalOpen(true);
  };

  const closeShareModal = () => {
    setObjectToShare(null);
    setShareFileModalOpen(false);
    setPreviewOpen(false);
  };

  const onShareItem = (item: BucketObject) => {
    setObjectToShare(item);
    shareObject();
  };

  const onPreviewItem = (item: BucketObject) => {
    setObjectToShare(item);
    setPreviewOpen(true);
  };

  const onRestoreItem = (item: BucketObject) => {
    setRestoreVersion(item);
    setRestoreVersionOpen(true);
  };

  const onDownloadItem = (item: BucketObject) => {
    downloadObject(dispatch, bucketName, internalPaths, item);
  };

  const onGlobalClick = (item: BucketObject) => {
    dispatch(setSelectedVersion(item.version_id || ""));
  };

  const filteredRecords = versions.filter((version) => {
    if (version.version_id) {
      return version.version_id.includes(searchVersions);
    }
    return false;
  });

  const closeRestoreModal = (reloadObjectData: boolean) => {
    setRestoreVersionOpen(false);
    setRestoreVersion(null);

    if (reloadObjectData) {
      dispatch(setLoadingVersions(true));
      dispatch(setLoadingObjectInfo(true));
    }
  };

  const closeDeleteNonCurrent = (reloadAfterDelete: boolean) => {
    setDeleteNonCurrentOpen(false);

    if (reloadAfterDelete) {
      dispatch(setLoadingVersions(true));
      dispatch(setSelectedVersion(""));
      dispatch(setLoadingObjectInfo(true));
    }
  };

  const closeSelectedVersions = (reloadOnComplete: boolean) => {
    setDelSelectedVOpen(false);

    if (reloadOnComplete) {
      dispatch(setLoadingVersions(true));
      dispatch(setSelectedVersion(""));
      dispatch(setLoadingObjectInfo(true));
      setSelectedItems([]);
    }
  };

  const totalSpace = versions.reduce((acc: number, currValue: BucketObject) => {
    if (currValue.size) {
      return acc + currValue.size;
    }
    return acc;
  }, 0);

  // The newest version is first in the list and has the highest number
  const versionNumber = (version: BucketObject) =>
    versions.length - versions.indexOf(version);

  filteredRecords.sort((a, b) => {
    switch (sortValue) {
      case "size":
        return (a.size || 0) - (b.size || 0);
      default:
        const dateA = new Date(a.last_modified || "").getTime();
        const dateB = new Date(b.last_modified || "").getTime();

        if (dateA < dateB) {
          return 1;
        }
        if (dateA > dateB) {
          return -1;
        }
        return 0;
    }
  });

  const onCheckVersion = (selectedVersion: string) => {
    if (selectedItems.includes(selectedVersion)) {
      const filteredItems = selectedItems.filter(
        (element) => element !== selectedVersion,
      );

      setSelectedItems(filteredItems);

      return;
    }

    const cloneState = [...selectedItems];
    cloneState.push(selectedVersion);

    setSelectedItems(cloneState);
  };

  return (
    <Fragment>
      {shareFileModalOpen && actualInfo && (
        <ShareFile
          open={shareFileModalOpen}
          closeModalAndRefresh={closeShareModal}
          bucketName={bucketName}
          dataObject={objectToShare || actualInfo}
        />
      )}
      {restoreVersionOpen && actualInfo && restoreVersion && (
        <RestoreFileVersion
          restoreOpen={restoreVersionOpen}
          bucketName={bucketName}
          versionToRestore={restoreVersion}
          objectPath={actualInfo.name || ""}
          onCloseAndUpdate={closeRestoreModal}
        />
      )}
      {previewOpen && actualInfo && (
        <PreviewFileModal
          open={previewOpen}
          bucketName={bucketName}
          actualInfo={{
            name: actualInfo.name || "",
            version_id:
              objectToShare && objectToShare.version_id
                ? objectToShare.version_id
                : "null",
            size: objectToShare && objectToShare.size ? objectToShare.size : 0,
            content_type: "",
            last_modified: actualInfo.last_modified || "",
          }}
          onClosePreview={() => {
            setPreviewOpen(false);
          }}
        />
      )}
      {deleteNonCurrentOpen && (
        <DeleteNonCurrent
          deleteOpen={deleteNonCurrentOpen}
          closeDeleteModalAndRefresh={closeDeleteNonCurrent}
          selectedBucket={bucketName}
          selectedObject={internalPaths}
        />
      )}
      {delSelectedVOpen && (
        <DeleteSelectedVersions
          selectedBucket={bucketName}
          selectedObject={internalPaths}
          deleteOpen={delSelectedVOpen}
          selectedVersions={selectedItems}
          closeDeleteModalAndRefresh={closeSelectedVersions}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b px-4 py-3">
          <BrowserBreadcrumbs
            bucketName={bucketName}
            internalPaths={internalPaths}
            hidePathButton={true}
          />
        </div>
        {loadError ? (
          <div className="p-4">
            <Alert
              variant="danger"
              title="Could not load the versions"
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setLoadError("");
                    dispatch(setLoadingVersions(true));
                  }}
                >
                  Try again
                </Button>
              }
            >
              {loadError}
            </Alert>
          </div>
        ) : !actualInfo ? (
          <div className="p-4">
            <ListSkeleton label="Loading versions" />
          </div>
        ) : (
          <Fragment>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
              <div className="min-w-0">
                <h3 className="font-semibold [overflow-wrap:anywhere]">
                  {objectNameArray[objectNameArray.length - 1] ||
                    actualInfo.name}{" "}
                  Versions
                </h3>
                <p className="text-foreground-muted">
                  {versions.length}
                  {moreVersionsThanLimit ? "+" : ""} Version
                  {versions.length === 1 ? "" : "s"}, {niceBytesInt(totalSpace)}
                  {moreVersionsThanLimit ? "+" : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  id="select-multiple-versions"
                  variant="outline"
                  icon={ListChecks}
                  aria-pressed={selectEnabled}
                  onClick={() => {
                    setSelectEnabled(!selectEnabled);
                    setSelectedItems([]);
                  }}
                >
                  {selectEnabled ? "Cancel selection" : "Select"}
                </Button>
                {selectEnabled && (
                  <Button
                    id="delete-multiple-versions"
                    variant="danger"
                    icon={Trash2}
                    onClick={() => setDelSelectedVOpen(true)}
                    disabled={selectedItems.length === 0}
                  >
                    Delete selected
                  </Button>
                )}
                <IconButton
                  id="delete-non-current"
                  label="Delete Non Current Versions"
                  icon={History}
                  variant="dangerGhost"
                  onClick={() => setDeleteNonCurrentOpen(true)}
                  disabled={versions.length <= 1}
                />
                <Select
                  id="sort-by"
                  label="Sort by"
                  options={[
                    { label: "Date", value: "date" },
                    { label: "Size", value: "size" },
                  ]}
                  value={sortValue}
                  onChange={(e) => setSortValue(e.target.value)}
                />
              </div>
            </div>
            {filteredRecords.length > 0 &&
            actualInfo.version_id &&
            actualInfo.version_id !== "null" ? (
              <ul
                aria-label="Versions"
                className="min-h-0 flex-1 overflow-y-auto"
              >
                {filteredRecords.map((version) => (
                  <FileVersionItem
                    key={version.version_id}
                    versionInfo={version}
                    index={versionNumber(version)}
                    onDownload={onDownloadItem}
                    onRestore={onRestoreItem}
                    onShare={onShareItem}
                    onPreview={onPreviewItem}
                    globalClick={onGlobalClick}
                    isSelected={selectedVersion === version.version_id}
                    checkable={selectEnabled}
                    onCheck={onCheckVersion}
                    isChecked={selectedItems.includes(version.version_id || "")}
                  />
                ))}
              </ul>
            ) : (
              <div className="p-4">
                <EmptyState
                  icon={searchVersions ? SearchX : Layers}
                  title={
                    searchVersions
                      ? `No versions match "${searchVersions}"`
                      : "This file has no saved versions"
                  }
                />
              </div>
            )}
          </Fragment>
        )}
      </div>
    </Fragment>
  );
};

export default VersionsNavigator;
