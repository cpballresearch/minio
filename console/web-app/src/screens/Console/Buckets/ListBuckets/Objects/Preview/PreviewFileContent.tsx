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

import React, { Fragment, useCallback, useEffect, useState } from "react";
import { FileX } from "lucide-react";
import get from "lodash/get";
import { AllowedPreviews, previewObjectType } from "../utils";
import { api } from "../../../../../../api";
import { EmptyState } from "../../../../../../components/ui/states";
import { Progress } from "../../../../../../components/ui/progress";
import PreviewPDF from "./PreviewPDF";
import { downloadObject } from "../../../../ObjectBrowser/utils";
import { useAppDispatch } from "../../../../../../store";
import { BucketObject } from "../../../../../../api/consoleApi";

interface IPreviewFileProps {
  bucketName: string;
  actualInfo: BucketObject;
}

const PreviewFile = ({ bucketName, actualInfo }: IPreviewFileProps) => {
  const dispatch = useAppDispatch();

  const [loading, setLoading] = useState<boolean>(true);
  const [failed, setFailed] = useState<boolean>(false);

  const [metaData, setMetaData] = useState<any>(null);
  const [isMetaDataLoaded, setIsMetaDataLoaded] = useState(false);

  const objectName = actualInfo?.name || "";

  const fetchMetadata = useCallback(() => {
    if (!isMetaDataLoaded) {
      api.buckets
        .getObjectMetadata(bucketName, {
          prefix: objectName,
          versionID: actualInfo.version_id || "",
        })
        .then((res) => {
          let metadata = get(res.data, "objectMetadata", {});
          setIsMetaDataLoaded(true);
          setMetaData(metadata);
        })
        .catch((err) => {
          console.error(
            "Error Getting Metadata Status: ",
            err,
            err?.detailedError,
          );
          setIsMetaDataLoaded(true);
        });
    }
  }, [bucketName, objectName, isMetaDataLoaded, actualInfo.version_id]);

  useEffect(() => {
    if (bucketName && objectName) {
      fetchMetadata();
    }
  }, [bucketName, objectName, fetchMetadata]);

  let path = "";

  if (actualInfo) {
    let basename = document.baseURI.replace(window.location.origin, "");
    path = `${window.location.origin}${basename}api/v1/buckets/${encodeURIComponent(bucketName)}/objects/download?preview=true&prefix=${encodeURIComponent(actualInfo.name || "")}`;
    if (actualInfo.version_id) {
      path = path.concat(`&version_id=${actualInfo.version_id}`);
    }
  }

  let objectType: AllowedPreviews = previewObjectType(metaData, objectName);

  const iframeLoaded = () => {
    setLoading(false);
  };

  const previewFailed = () => {
    setLoading(false);
    setFailed(true);
  };

  if (failed || (isMetaDataLoaded && objectType === "none")) {
    return (
      <EmptyState icon={FileX} title="Preview unavailable">
        File couldn't be previewed using file extension or mime type. Please try
        Download instead
      </EmptyState>
    );
  }

  return (
    <Fragment>
      {loading && <Progress label="Loading preview" />}
      {isMetaDataLoaded && (
        <Fragment>
          {objectType === "video" && (
            <video
              className="mx-auto block max-h-[70dvh] max-w-full"
              autoPlay
              controls
              playsInline
              onLoadedData={iframeLoaded}
            >
              <source src={path} type="video/mp4" onError={previewFailed} />
            </video>
          )}
          {objectType === "audio" && (
            <audio
              className="block w-full"
              autoPlay
              controls
              onLoadedData={iframeLoaded}
            >
              <source src={path} type="audio/mpeg" onError={previewFailed} />
            </audio>
          )}
          {objectType === "image" && (
            <img
              className="mx-auto block max-h-[70dvh] max-w-full object-contain"
              src={path}
              alt={`Preview of ${objectName}`}
              onLoad={iframeLoaded}
              onError={previewFailed}
            />
          )}
          {objectType === "pdf" && (
            <PreviewPDF
              path={path}
              onLoad={iframeLoaded}
              loading={loading}
              downloadFile={() => {
                downloadObject(dispatch, bucketName, objectName, actualInfo);
              }}
            />
          )}
          {!["video", "audio", "image", "pdf"].includes(objectType) && (
            <iframe
              src={path}
              title="File Preview"
              // The files have no colors of their own, so the page must be light
              className={`h-[70dvh] w-full rounded-md border-0 bg-[white] [color-scheme:light] ${
                loading ? "hidden" : ""
              }`}
              onLoad={iframeLoaded}
            >
              File couldn't be loaded. Please try Download instead
            </iframe>
          )}
        </Fragment>
      )}
    </Fragment>
  );
};

export default PreviewFile;
