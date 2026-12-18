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
import { Menu } from "lucide-react";
import { useAppDispatch } from "../../../../store";
import { menuAutoResize } from "../../../../systemSlice";
import { Button } from "../../../../components/ui/button";
import useWindowWidth from "../Hooks/useWindowWidth";
import useMenuHidden from "../../Menu/useMenuHidden";
import ObjectManagerButton from "../ObjectManager/ObjectManagerButton";
import DarkModeActivator from "../DarkModeActivator/DarkModeActivator";

interface IPageHeaderWrapper {
  label: React.ReactNode;
  middleComponent?: React.ReactNode;
  actions?: React.ReactNode;
}

const PageHeaderWrapper = ({
  label,
  actions,
  middleComponent,
}: IPageHeaderWrapper) => {
  const dispatch = useAppDispatch();
  const menuHidden = useMenuHidden();
  const phone = useWindowWidth() < 768;

  return (
    <header className="relative z-30 flex min-h-16 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b bg-surface px-page py-2">
      {phone && !menuHidden && (
        <Button
          id="open-menu"
          variant="ghost"
          size="icon"
          icon={Menu}
          aria-label="Open menu"
          className="-ml-2"
          onClick={() => dispatch(menuAutoResize(true))}
        />
      )}
      <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{label}</h1>
      {middleComponent && (
        <div className="order-last w-full md:order-none md:w-72 lg:w-96">
          {middleComponent}
        </div>
      )}
      <div className="flex items-center gap-1">
        {actions}
        <DarkModeActivator />
        <ObjectManagerButton />
      </div>
    </header>
  );
};

export default PageHeaderWrapper;
