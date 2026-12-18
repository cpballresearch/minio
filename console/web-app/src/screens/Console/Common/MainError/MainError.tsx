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

import React, { useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { AppState, useAppDispatch } from "../../../../store";
import { setErrorSnackMessage } from "../../../../systemSlice";
import { Toast } from "../../../../components/ui/toast";

const MainError = () => {
  const dispatch = useAppDispatch();
  const { message, detailedErrorMsg, type } = useSelector(
    (state: AppState) => state.system.snackBar,
  );

  const clear = useCallback(() => {
    dispatch(setErrorSnackMessage({ detailedError: "", errorMessage: "" }));
  }, [dispatch]);

  // Drop an error that is left from the page before
  useEffect(clear, [clear]);

  if (type !== "error" || !message) {
    return null;
  }
  return (
    <Toast
      variant="danger"
      message={detailedErrorMsg || `${message}.`}
      seconds={10}
      onClose={clear}
    />
  );
};

export default MainError;
