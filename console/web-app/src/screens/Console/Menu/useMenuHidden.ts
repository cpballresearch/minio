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

import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { selFeatures } from "../consoleSlice";
import { AppState } from "../../../store";

const useMenuHidden = () => {
  const { pathname = "" } = useLocation();
  const features = useSelector(selFeatures);
  const anonymousMode = useSelector(
    (state: AppState) => state.system.anonymousMode,
  );
  return (
    anonymousMode ||
    !!features?.includes("hide-menu") ||
    !!features?.includes("object-browser-only") ||
    pathname.endsWith("/hop")
  );
};

export default useMenuHidden;
