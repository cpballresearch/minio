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
import { AppState } from "../../../../../../store";
import { hasPermission } from "../../../../../../common/SecureComponent";
import { IAM_SCOPES } from "../../../../../../common/SecureComponent/permissions";
import { Switch } from "../../../../../../components/ui/field";

interface IBypassGovernance {
  bucketName: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

// Shown only to users who may bypass it, in buckets with governance retention
const BypassGovernance = ({
  bucketName,
  checked,
  onChange,
}: IBypassGovernance) => {
  const retentionConfig = useSelector(
    (state: AppState) => state.objectBrowser.retentionConfig,
  );

  return hasPermission(
    [bucketName],
    [IAM_SCOPES.S3_BYPASS_GOVERNANCE_RETENTION],
  ) && retentionConfig?.mode === "governance" ? (
    <Switch
      id="bypass_governance"
      label="Bypass Governance Mode"
      checked={checked}
      onChange={onChange}
    />
  ) : null;
};

export default BypassGovernance;
