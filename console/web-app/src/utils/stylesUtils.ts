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

import { IEmbeddedCustomStyles } from "../common/types";
import get from "lodash/get";

const tinycolor = require("tinycolor2");

export const getOverrideColorVariants: (
  customStyles: string,
) => false | IEmbeddedCustomStyles = (customStyles) => {
  try {
    return JSON.parse(atob(customStyles)) as IEmbeddedCustomStyles;
  } catch (e) {
    console.error("Error processing override styles, skipping.", e);
    return false;
  }
};

export const isDarkModeOn = () => {
  const darkMode = localStorage.getItem("dark-mode");

  if (!darkMode) {
    const systemDarkMode = window.matchMedia("(prefers-color-scheme: dark)");
    return get(systemDarkMode, "matches", false);
  }

  return darkMode === "on";
};

export const storeDarkMode = (mode: "on" | "off") => {
  localStorage.setItem("dark-mode", mode);
};

// The same custom colors as CSS variables, for the Tailwind components
export const customThemeVariables = (
  styles: IEmbeddedCustomStyles,
): Record<string, string> => {
  const soft = (color?: string) =>
    tinycolor.mix(styles.boxBackground, color, 15).toRgbString();
  const colors: Record<string, string | undefined> = {
    background: styles.backgroundColor,
    surface: styles.boxBackground,
    "surface-muted": styles.tableColors?.hoverColor,
    foreground: styles.fontColor,
    "foreground-muted": styles.secondaryFontColor,
    border: styles.borderColor,
    "border-control": styles.inputBox?.border,
    primary: styles.buttonStyles?.backgroundColor,
    "primary-hover": styles.buttonStyles?.hoverColor,
    "primary-foreground": styles.buttonStyles?.textColor,
    "primary-text": styles.buttonStyles?.backgroundColor,
    "primary-soft": soft(styles.buttonStyles?.backgroundColor),
    danger: styles.errorColor,
    "danger-hover": styles.errorColor,
    "danger-foreground": tinycolor
      .mostReadable(styles.errorColor, ["#fff", "#000"])
      .toRgbString(),
    "danger-soft": soft(styles.errorColor),
    success: styles.okColor,
    "success-soft": soft(styles.okColor),
    warning: styles.warnColor,
    "warning-soft": soft(styles.warnColor),
  };
  return Object.fromEntries(
    Object.entries(colors)
      .filter(([, value]) => tinycolor(value).isValid())
      .map(([name, value]) => {
        const { r, g, b } = tinycolor(value).toRgb();
        return [`--${name}`, `${r} ${g} ${b}`];
      }),
  );
};
