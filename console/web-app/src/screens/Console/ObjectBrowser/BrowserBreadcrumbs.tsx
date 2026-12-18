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
import { useSelector } from "react-redux";
import CopyToClipboard from "react-copy-to-clipboard";
import { Link, useNavigate } from "react-router-dom";
import { safeDecodeURIComponent } from "../../../common/utils";
import { ArrowLeft, Copy, FolderPlus } from "lucide-react";
import { Button, IconButton } from "../../../components/ui/button";
import { hasPermission } from "../../../common/SecureComponent";
import {
  IAM_SCOPES,
  permissionTooltipHelper,
} from "../../../common/SecureComponent/permissions";
import withSuspense from "../Common/Components/withSuspense";
import { setSnackBarMessage } from "../../../systemSlice";
import { AppState, useAppDispatch } from "../../../store";
import { setVersionsModeEnabled } from "./objectBrowserSlice";
import { getSessionGrantsWildCard } from "../Buckets/ListBuckets/UploadPermissionUtils";

const CreatePathModal = withSuspense(
  React.lazy(
    () => import("../Buckets/ListBuckets/Objects/ListObjects/CreatePathModal"),
  ),
);

interface IObjectBrowser {
  bucketName: string;
  internalPaths: string;
  hidePathButton?: boolean;
}

const BrowserBreadcrumbs = ({
  bucketName,
  internalPaths,
  hidePathButton,
}: IObjectBrowser) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const rewindEnabled = useSelector(
    (state: AppState) => state.objectBrowser.rewind.rewindEnabled,
  );
  const versionsMode = useSelector(
    (state: AppState) => state.objectBrowser.versionsMode,
  );
  const versionedFile = useSelector(
    (state: AppState) => state.objectBrowser.versionedFile,
  );
  const anonymousMode = useSelector(
    (state: AppState) => state.system.anonymousMode,
  );

  const [createFolderOpen, setCreateFolderOpen] = useState<boolean>(false);
  const [canCreateSubpath, setCanCreateSubpath] = useState<boolean>(false);

  const putObjectPermScopes = [
    IAM_SCOPES.S3_PUT_OBJECT,
    IAM_SCOPES.S3_PUT_ACTIONS,
  ];

  const sessionGrants = useSelector((state: AppState) =>
    state.console.session ? state.console.session.permissions || {} : {},
  );

  let paths = internalPaths;

  if (internalPaths !== "") {
    paths = `/${internalPaths}`;
  }

  const splitPaths = paths.split("/").filter((path) => path !== "");
  const lastBreadcrumbsIndex = splitPaths.length - 1;

  const pathToCheckPerms = bucketName + paths || bucketName;
  const sessionGrantWildCards = getSessionGrantsWildCard(
    sessionGrants,
    pathToCheckPerms,
    putObjectPermScopes,
  );

  useEffect(() => {
    const pathResource = `arn:aws:s3:::${pathToCheckPerms.replace(/\/$/, "")}/`;
    setCanCreateSubpath(
      Object.entries(sessionGrants).some(
        ([grant, actions]) =>
          grant.startsWith(pathResource) &&
          grant.includes("/*") &&
          actions.some((action) =>
            [
              IAM_SCOPES.S3_PUT_OBJECT,
              IAM_SCOPES.S3_PUT_ACTIONS,
              IAM_SCOPES.S3_ALL_ACTIONS,
            ].includes(action),
          ),
      ),
    );
  }, [pathToCheckPerms, internalPaths, sessionGrants]);

  const canCreatePath =
    hasPermission(
      [pathToCheckPerms, ...sessionGrantWildCards],
      putObjectPermScopes,
    ) ||
    anonymousMode ||
    canCreateSubpath;

  const leaveVersions = () => {
    dispatch(setVersionsModeEnabled({ status: false, objectName: "" }));
  };

  const crumbs = [
    { label: bucketName, to: `/browser/${encodeURIComponent(bucketName)}` },
    ...splitPaths
      .filter(
        (path, index) =>
          index !== lastBreadcrumbsIndex || path !== versionedFile,
      )
      .map((path, index) => ({
        label: safeDecodeURIComponent(path), // Only for display
        to: `/browser/${encodeURIComponent(bucketName)}/${encodeURIComponent(
          `${splitPaths.slice(0, index + 1).join("/")}/`,
        )}`,
      })),
    ...(versionsMode ? [{ label: `${versionedFile} - Versions`, to: "" }] : []),
  ];

  const closeAddFolderModal = () => {
    setCreateFolderOpen(false);
  };

  const goBackFunction = () => {
    if (versionsMode) {
      leaveVersions();
    } else {
      if (splitPaths.length === 0) {
        return;
      }

      const prevPath = splitPaths.slice(0, -1);

      navigate(
        `/browser/${bucketName}${
          prevPath.length > 0
            ? `/${encodeURIComponent(`${prevPath.join("/")}/`)}`
            : ""
        }`,
      );
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {createFolderOpen && (
        <CreatePathModal
          modalOpen={createFolderOpen}
          bucketName={bucketName}
          folderName={internalPaths}
          onClose={closeAddFolderModal}
          limitedSubPath={
            canCreateSubpath &&
            !(
              hasPermission(
                [pathToCheckPerms, ...sessionGrantWildCards],
                putObjectPermScopes,
              ) || anonymousMode
            )
          }
        />
      )}
      <IconButton
        id="go-back"
        label="Go back"
        icon={ArrowLeft}
        onClick={goBackFunction}
        disabled={!versionsMode && splitPaths.length === 0}
      />
      <nav
        aria-label="Folder path"
        className="flex min-w-0 flex-1 basis-40 flex-wrap items-center gap-x-1.5"
      >
        {crumbs.map(({ label, to }, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={`${index}-${label}`}>
              {index > 0 && (
                <span aria-hidden className="text-foreground-muted">
                  /
                </span>
              )}
              {last ? (
                <span
                  aria-current="page"
                  className="min-w-0 max-w-full truncate whitespace-pre font-semibold"
                >
                  {label}
                </span>
              ) : (
                <Link
                  to={to}
                  onClick={leaveVersions}
                  className="min-w-0 max-w-full truncate whitespace-pre rounded-sm py-1 text-primary hover:underline"
                >
                  {label}
                </Link>
              )}
            </Fragment>
          );
        })}
      </nav>
      <CopyToClipboard text={`${bucketName}/${splitPaths.join("/")}`}>
        <IconButton
          id="copy-path"
          label="Copy path"
          icon={Copy}
          onClick={() => {
            dispatch(setSnackBarMessage("Path copied to clipboard"));
          }}
        />
      </CopyToClipboard>
      {!hidePathButton && (
        <Button
          id="new-path"
          variant="outline"
          icon={FolderPlus}
          onClick={() => setCreateFolderOpen(true)}
          disabled={anonymousMode ? false : rewindEnabled || !canCreatePath}
          tooltip={
            canCreatePath
              ? undefined
              : permissionTooltipHelper(
                  [IAM_SCOPES.S3_PUT_OBJECT, IAM_SCOPES.S3_PUT_ACTIONS],
                  "create a folder",
                )
          }
        >
          New folder
        </Button>
      )}
    </div>
  );
};

export default BrowserBreadcrumbs;
