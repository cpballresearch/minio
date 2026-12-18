// This file is part of MinIO Console Server
// Copyright (c) 2023 MinIO, Inc.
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
import { Moon, Sun } from "lucide-react";
import { useSelector } from "react-redux";
import { IconButton } from "../../../../components/ui/button";
import { AppState, useAppDispatch } from "../../../../store";
import { setDarkMode } from "../../../../systemSlice";
import { storeDarkMode } from "../../../../utils/stylesUtils";

const DarkModeActivator = () => {
  const dispatch = useAppDispatch();
  const darkMode = useSelector((state: AppState) => state.system.darkMode);

  return (
    <IconButton
      id="dark-mode-activator"
      icon={darkMode ? Sun : Moon}
      label={darkMode ? "Light mode" : "Dark mode"}
      onClick={() => {
        dispatch(setDarkMode(!darkMode));
        storeDarkMode(darkMode ? "off" : "on");
      }}
    />
  );
};

export default DarkModeActivator;
