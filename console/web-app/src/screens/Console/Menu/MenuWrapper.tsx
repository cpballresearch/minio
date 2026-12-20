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

import React, { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Settings,
  Users,
  X,
} from "lucide-react";
import { AppState, useAppDispatch } from "../../../store";
import { Bucket } from "../../../api/consoleApi";
import { api } from "../../../api";
import { errorToHandler } from "../../../api/errors";
import {
  menuAutoResize,
  menuOpen,
  setBucketLoadListing,
  setErrorSnackMessage,
} from "../../../systemSlice";
import {
  CONSOLE_UI_RESOURCE,
  IAM_PAGES,
  IAM_PAGES_PERMISSIONS,
  IAM_SCOPES,
} from "../../../common/SecureComponent/permissions";
import { hasPermission } from "../../../common/SecureComponent";
import Brand from "../../../common/Brand";
import { Button, IconButton } from "../../../components/ui/button";
import { cn } from "../../../components/ui/cn";
import { setAddBucketOpen } from "../Buckets/ListBuckets/AddBucket/addBucketsSlice";
import useWindowWidth from "../Common/Hooks/useWindowWidth";
import { getLicenseConsent } from "../License/utils";
import BucketsListing from "./Listing/BucketsListing";
import MenuItem from "./MenuItem";

const MenuWrapper = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname = "" } = useLocation();
  const phone = useWindowWidth() < 768;

  // Loaded here because the phone menu is not on the page while it is closed
  const loading = useSelector(
    (state: AppState) => state.system.loadBucketsListing,
  );

  const [buckets, setBuckets] = useState<Bucket[]>([]);

  useEffect(() => {
    if (loading) {
      api.buckets
        .listBuckets()
        .then((res) => setBuckets(res.data.buckets || []))
        .catch((err) =>
          dispatch(setErrorSnackMessage(errorToHandler(err.error))),
        )
        // Also after an error: the Buckets page waits for this
        .finally(() => dispatch(setBucketLoadListing(false)));
    }
  }, [loading, dispatch]);

  const sidebarOpen = useSelector(
    (state: AppState) => state.system.sidebarOpen,
  );
  const collapsed = !phone && !sidebarOpen;

  // On phones the menu covers the page, so it closes after a choice.
  // This does not change the stored preference for large screens.
  const closeOnPhone = () => {
    if (phone) {
      dispatch(menuAutoResize(false));
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(closeOnPhone, [pathname]);

  const items = (
    <>
      {hasPermission("*", [IAM_SCOPES.S3_CREATE_BUCKET]) && (
        <MenuItem
          id="create-bucket-menu"
          icon={Plus}
          label="Create bucket"
          collapsed={collapsed}
          onClick={() => {
            closeOnPhone();
            dispatch(setAddBucketOpen(true));
          }}
        />
      )}
      {hasPermission(
        CONSOLE_UI_RESOURCE,
        IAM_PAGES_PERMISSIONS[IAM_PAGES.USERS],
      ) && (
        <>
          <MenuItem
            id="manage-buckets"
            icon={Package}
            label="Manage buckets"
            collapsed={collapsed}
            to={IAM_PAGES.BUCKETS}
          />
          <MenuItem
            id="manage-users"
            icon={Users}
            label="Manage users"
            collapsed={collapsed}
            to={IAM_PAGES.USERS}
          />
        </>
      )}
      {hasPermission(
        CONSOLE_UI_RESOURCE,
        IAM_PAGES_PERMISSIONS[IAM_PAGES.SETTINGS],
      ) && (
        <MenuItem
          id="server-settings"
          icon={Settings}
          label="Server settings"
          collapsed={collapsed}
          to={IAM_PAGES.SETTINGS}
        />
      )}
      <BucketsListing buckets={buckets} collapsed={collapsed} />
      <div className="flex flex-col gap-1 border-t pt-3">
        <MenuItem
          id="documentation"
          icon={BookOpen}
          label="Documentation"
          collapsed={collapsed}
          href="https://docs.min.io/community/minio-object-store/index.html?ref=con"
        />
        <MenuItem
          id="license"
          icon={ScrollText}
          label="License"
          collapsed={collapsed}
          to={IAM_PAGES.LICENSE}
          badge={getLicenseConsent() ? undefined : "not acknowledged"}
        />
        <MenuItem
          id="sign-out"
          icon={LogOut}
          label="Sign out"
          collapsed={collapsed}
          onClick={() => navigate("/logout")}
        />
      </div>
    </>
  );

  if (phone) {
    return (
      <DialogPrimitive.Root
        open={sidebarOpen}
        onOpenChange={(open) => dispatch(menuAutoResize(open))}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[1100] bg-overlay motion-safe:animate-fade-in" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              document.getElementById("open-menu")?.focus();
            }}
            className="fixed inset-y-0 left-0 z-[1100] flex w-72 max-w-[85vw] flex-col gap-1 overflow-y-auto border-r bg-surface p-3 shadow-lg motion-safe:animate-fade-in"
          >
            <div className="flex items-center justify-between pb-2 pl-3">
              <DialogPrimitive.Title>
                <Brand />
                <span className="sr-only"> menu</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  icon={X}
                  aria-label="Close menu"
                />
              </DialogPrimitive.Close>
            </div>
            {items}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-dvh shrink-0 flex-col gap-1 overflow-y-auto border-r bg-surface p-3",
        collapsed ? "w-[4.25rem]" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex items-center pb-2",
          collapsed ? "flex-col gap-1" : "justify-between pl-3",
        )}
      >
        <Brand variant={collapsed ? "mark" : "full"} />
        <IconButton
          id="menu-toggle"
          icon={collapsed ? PanelLeftOpen : PanelLeftClose}
          label={collapsed ? "Expand menu" : "Collapse menu"}
          aria-expanded={!collapsed}
          onClick={() => dispatch(menuOpen(collapsed))}
        />
      </div>
      {items}
    </nav>
  );
};

export default MenuWrapper;
