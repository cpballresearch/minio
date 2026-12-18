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

import React from "react";
import { X } from "lucide-react";
import { IconButton } from "../../../../../../components/ui/button";
import { cn } from "../../../../../../components/ui/cn";

interface IDetailsListPanel {
  open: boolean;
  className?: string;
  closePanel: () => void;
  children: React.ReactNode;
}

const DetailsListPanel = ({
  open,
  closePanel,
  className,
  children,
}: IDetailsListPanel) =>
  open ? (
    <div
      id="details-panel"
      role="region"
      aria-label="File details"
      className={cn(
        "relative w-full overflow-y-auto overflow-x-hidden max-lg:border-t lg:w-80 lg:shrink-0 lg:border-l",
        className,
      )}
    >
      <IconButton
        id="close-details-list"
        label="Close details"
        icon={X}
        onClick={closePanel}
        className="absolute right-2 top-2.5"
      />
      {children}
    </div>
  ) : null;

export default DetailsListPanel;
