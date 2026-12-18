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

import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import CopyToClipboard from "react-copy-to-clipboard";
import { Copy } from "lucide-react";
import { Alert } from "../../../../../../components/ui/alert";
import { Button } from "../../../../../../components/ui/button";
import { Dialog, DialogBody } from "../../../../../../components/ui/dialog";
import { Progress } from "../../../../../../components/ui/progress";
import DaysSelector from "../../../../Common/FormComponents/DaysSelector/DaysSelector";
import { niceTimeFromSeconds } from "../../../../../../common/utils";
import { selDistSet, setSnackBarMessage } from "../../../../../../systemSlice";
import { useAppDispatch } from "../../../../../../store";
import { BucketObject } from "api/consoleApi";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import { getMaxShareLinkExpTime } from "screens/Console/ObjectBrowser/objectBrowserThunks";
import { maxShareLinkExpTime } from "screens/Console/ObjectBrowser/objectBrowserSlice";
import debounce from "lodash/debounce";

interface IShareFileProps {
  open: boolean;
  bucketName: string;
  dataObject: BucketObject;
  closeModalAndRefresh: () => void;
}

const ShareFile = ({
  open,
  closeModalAndRefresh,
  bucketName,
  dataObject,
}: IShareFileProps) => {
  const dispatch = useAppDispatch();
  const distributedSetup = useSelector(selDistSet);
  const maxShareLinkExpTimeVal = useSelector(maxShareLinkExpTime);
  const [shareURL, setShareURL] = useState<string>("");
  const [isLoadingVersion, setIsLoadingVersion] = useState<boolean>(true);
  const [isLoadingFile, setIsLoadingFile] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [dateValid, setDateValid] = useState<boolean>(true);
  const [versionID, setVersionID] = useState<string>("null");

  const [error, setError] = useState<string>("");

  const debouncedDateChange = useMemo(
    () =>
      debounce((newDate: string, isValid: boolean) => {
        setDateValid(isValid);
        setSelectedDate(isValid ? newDate : "");
        if (!isValid) {
          setShareURL("");
        }
      }, 300),
    [],
  );

  useEffect(() => {
    dispatch(getMaxShareLinkExpTime());
  }, [dispatch]);

  useEffect(() => {
    // In case version is undefined, we get the latest version of the object
    if (dataObject.version_id === undefined) {
      // In case it is not distributed setup, then we default to "null";
      if (distributedSetup) {
        api.buckets
          .listObjects(bucketName, {
            prefix: dataObject.name || "",
            with_versions: distributedSetup,
          })
          .then((res) => {
            const result: BucketObject[] = res.data.objects || [];

            const latestVersion: BucketObject | undefined = result.find(
              (elem: BucketObject) => elem.is_latest,
            );

            if (latestVersion) {
              setVersionID(`${latestVersion.version_id}`);
              return;
            }

            // Version couldn't be retrieved, we default
            setVersionID("null");
          })
          .catch((err) => {
            setError(errorToHandler(err.error).errorMessage);
          });

        setIsLoadingVersion(false);
        return;
      }
      setVersionID("null");
      setIsLoadingVersion(false);
      return;
    }
    setVersionID(dataObject.version_id || "null");
    setIsLoadingVersion(false);
  }, [bucketName, dataObject, distributedSetup, dispatch]);

  useEffect(() => {
    if (dateValid && !isLoadingVersion) {
      setIsLoadingFile(true);
      setShareURL("");
      setError("");

      const slDate = new Date(`${selectedDate}`);
      const currDate = new Date();

      const diffDate = Math.ceil(
        (slDate.getTime() - currDate.getTime()) / 1000,
      );

      if (diffDate > 0) {
        api.buckets
          .shareObject(bucketName, {
            prefix: dataObject.name || "",
            version_id: versionID,
            expires: selectedDate !== "" ? `${diffDate}s` : "",
          })
          .then((res) => {
            setShareURL(res.data);
            setIsLoadingFile(false);
          })
          .catch((err) => {
            setError(errorText(errorToHandler(err.error)));
            setShareURL("");
            setIsLoadingFile(false);
          });
      }
    }
  }, [
    dataObject,
    selectedDate,
    bucketName,
    dateValid,
    setShareURL,
    dispatch,
    distributedSetup,
    isLoadingVersion,
    versionID,
  ]);

  if (!open) {
    return null;
  }

  return (
    <Dialog
      title="Share File"
      description={`The following URL lets you share this object without requiring a login. The URL expires automatically at the earlier of your configured time (${niceTimeFromSeconds(maxShareLinkExpTimeVal)}) or the expiration of your current web session.`}
      onClose={closeModalAndRefresh}
    >
      <DialogBody>
        {isLoadingVersion ? (
          <Progress label="Loading file version" />
        ) : (
          <>
            <DaysSelector
              id="date"
              label="Active for"
              maxSeconds={maxShareLinkExpTimeVal}
              onChange={debouncedDateChange}
              entity="Link"
            />
            {error ? (
              <Alert variant="danger">{error}</Alert>
            ) : (
              <div className="flex items-center gap-2 rounded-md border bg-surface-muted p-1 pl-3">
                <output
                  htmlFor="date-days date-hours date-minutes"
                  title={shareURL}
                  className="min-w-0 flex-1 truncate"
                >
                  {shareURL ||
                    (isLoadingFile && dateValid ? "Making the link..." : "")}
                </output>
                <CopyToClipboard text={shareURL}>
                  <Button
                    id="copy-path"
                    icon={Copy}
                    disabled={shareURL === "" || isLoadingFile}
                    onClick={() => {
                      dispatch(
                        setSnackBarMessage("Share URL Copied to clipboard"),
                      );
                    }}
                  >
                    Copy
                  </Button>
                </CopyToClipboard>
              </div>
            )}
            <details className="text-foreground-muted">
              <summary className="cursor-pointer rounded-sm">
                Need a link that works longer?
              </summary>
              <div className="mt-2 flex flex-col gap-2">
                <p>
                  You can reset your session by logging out and logging back in
                  to the web UI.
                </p>
                <p>
                  You can increase the maximum configuration time by setting the
                  MINIO_STS_DURATION environment variable on all your nodes.
                </p>
                <p>
                  You can use <strong>mc share</strong> as an alternative to
                  this UI, where the session length does not limit the URL
                  validity.
                </p>
              </div>
            </details>
          </>
        )}
      </DialogBody>
    </Dialog>
  );
};

export default ShareFile;
