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

import React, { ReactElement, useEffect, useRef, useState } from "react";
import { FixedSizeList, ListChildComponentProps } from "react-window";

type RenderRow = (index: number) => ReactElement | null;

interface VirtualizedListProps {
  rowRenderFunction: RenderRow;
  totalItems: number;
  itemHeight: number;
}

const Row = ({ index, style, data }: ListChildComponentProps<RenderRow>) => (
  <div style={style}>{data(index)}</div>
);

// Fills its parent, which needs a height and "relative"
const VirtualizedList = ({
  rowRenderFunction,
  totalItems,
  itemHeight,
}: VirtualizedListProps) => {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.contentRect.height),
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <FixedSizeList
        className="[scrollbar-gutter:stable]"
        itemSize={itemHeight}
        height={height}
        width="100%"
        itemCount={totalItems}
        itemData={rowRenderFunction}
      >
        {Row}
      </FixedSizeList>
    </div>
  );
};

export default VirtualizedList;
