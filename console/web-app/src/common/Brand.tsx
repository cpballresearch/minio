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
import { ReactComponent as Logo } from "../icons/cpbs3-logo.svg";
import { ReactComponent as Mark } from "../icons/cpbs3-mark.svg";
import { cn } from "../components/ui/cn";

const Brand = ({
  variant = "full",
  className,
}: {
  variant?: "full" | "mark";
  className?: string;
}) => {
  const Svg = variant === "full" ? Logo : Mark;
  return (
    <Svg
      role="img"
      aria-label="CPB S3"
      className={cn("block h-9 w-auto", className)}
    />
  );
};

export default Brand;
