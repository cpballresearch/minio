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

import React, { useState } from "react";
import { useSelector } from "react-redux";
import { AppState, useAppDispatch } from "../../../store";
import { setAcknowledgeLicense } from "../../../systemSlice";
import { Alert } from "../../../components/ui/alert";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../components/ui/dialog";
import LicenseFAQ from "./LicenseFAQ";
import LicenseLink, { ExternalLink } from "./LicenseLink";
import { setLicenseConsent } from "./utils";

const LicenseConsentModal = () => {
  const dispatch = useAppDispatch();

  const [displayForceAcknowledge, setDisplayForceAcknowledge] =
    useState<boolean>(false);

  const licenseAcknowledged = useSelector(
    (state: AppState) => state.system.licenseAcknowledged,
  );

  const recordAgplConsent = () => {
    setLicenseConsent(); //to Local storage.
    dispatch(setAcknowledgeLicense(true));
  };

  if (licenseAcknowledged) {
    return null;
  }

  return (
    <Dialog
      title="License"
      description="GNU Affero General Public License v3"
      hideClose
      // Escape and clicks outside do not close it, they show the reminder
      onClose={() => setDisplayForceAcknowledge(true)}
      className="max-w-2xl"
    >
      {displayForceAcknowledge && (
        <div role="status" className="px-card pt-2">
          <Alert variant="warning" title="Please read the license statement">
            Click on the Acknowledge button to continue
          </Alert>
        </div>
      )}
      <DialogBody>
        <p>
          By using this software, you acknowledge that MinIO software is
          licensed under the <LicenseLink />, for which, the full text can be
          found here:{" "}
          <ExternalLink href="https://www.gnu.org/licenses/agpl-3.0.html">
            https://www.gnu.org/licenses/agpl-3.0.html.
          </ExternalLink>
        </p>
        <p>
          Please review the terms carefully and ensure you are in compliance
          with the obligations of the license. If you are not able to satisfy
          the license obligations, we offer a commercial license which is
          available here:{" "}
          <ExternalLink href="https://min.io/signup?ref=con">
            https://min.io/signup.
          </ExternalLink>
        </p>
        <LicenseFAQ />
      </DialogBody>
      <DialogFooter>
        <Button
          id="acknowledge-confirm"
          className="max-md:w-full"
          onClick={recordAgplConsent}
        >
          Acknowledge
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

export default LicenseConsentModal;
