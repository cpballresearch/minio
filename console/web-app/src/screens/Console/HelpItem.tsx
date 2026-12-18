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
import { DocItem } from "./HelpMenu.types";
import MoreLink from "../../common/MoreLink";
import placeholderImg from "../../placeholderimage.png";

interface IHelpItemProps {
  item: DocItem;
  displayImage: boolean;
}

const HelpItem = ({ item, displayImage }: IHelpItemProps) => (
  <div className="flex gap-4">
    {displayImage && (
      <div
        aria-hidden
        className="hidden h-24 w-40 shrink-0 rounded-md bg-cover bg-center sm:block"
        style={{
          backgroundImage: `url(${item.img}), url(${placeholderImg})`,
        }}
      />
    )}
    <div className="min-w-0 flex-1">
      <h3 className="font-semibold">{item.title}</h3>
      <p className="line-clamp-3 whitespace-pre-line text-foreground-muted">
        {item.body}
      </p>
      <MoreLink text="Learn more" link={item.url} />
    </div>
  </div>
);

export default HelpItem;
