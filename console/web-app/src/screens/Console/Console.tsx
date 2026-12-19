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

import React, { Fragment, Suspense, useEffect, useLayoutEffect } from "react";
import debounce from "lodash/debounce";
import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import { selFeatures, selSession } from "./consoleSlice";

import { AppState, useAppDispatch } from "../../store";
import MainError from "./Common/MainError/MainError";
import {
  CONSOLE_UI_RESOURCE,
  IAM_PAGES,
  IAM_PAGES_PERMISSIONS,
} from "../../common/SecureComponent/permissions";
import { hasPermission } from "../../common/SecureComponent";
import { IRouteRule } from "./Menu/types";
import {
  getSidebarPreference,
  menuAutoResize,
  setSnackBarMessage,
} from "../../systemSlice";
import { Progress } from "../../components/ui/progress";
import { Toast } from "../../components/ui/toast";
import MenuWrapper from "./Menu/MenuWrapper";
import useMenuHidden from "./Menu/useMenuHidden";
import LoadingComponent from "../../common/LoadingComponent";
import AddBucketModal from "./Buckets/ListBuckets/AddBucket/AddBucketModal";

const ObjectManager = React.lazy(
  () => import("./Common/ObjectManager/ObjectManager"),
);

const ObjectBrowser = React.lazy(() => import("./ObjectBrowser/ObjectBrowser"));

const Buckets = React.lazy(() => import("./Buckets/Buckets"));

const Users = React.lazy(() => import("./Users/Users"));

const ServerSettings = React.lazy(() => import("./Settings/ServerSettings"));

const License = React.lazy(() => import("./License/License"));

const Console = () => {
  const dispatch = useAppDispatch();
  const hideMenu = useMenuHidden();
  const open = useSelector((state: AppState) => state.system.sidebarOpen);
  const session = useSelector(selSession);
  const features = useSelector(selFeatures);
  const snackBarMessage = useSelector(
    (state: AppState) => state.system.snackBar,
  );
  const loadingProgress = useSelector(
    (state: AppState) => state.system.loadingProgress,
  );
  const createBucketOpen = useSelector(
    (state: AppState) => state.addBucket.addBucketOpen,
  );

  const obOnly = !!features?.includes("object-browser-only");

  useEffect(() => {
    dispatch({ type: "socket/OBConnect" });
  }, [dispatch]);

  // Layout effect to be executed after last re-render for resizing only
  useLayoutEffect(() => {
    let width = window.innerWidth;
    // Debounce to not execute constantly
    const debounceSize = debounce(() => {
      // The keyboard of a phone only changes the height
      if (window.innerWidth === width) {
        return;
      }
      width = window.innerWidth;
      if (open && window.innerWidth <= 800) {
        dispatch(menuAutoResize(false));
      } else if (!open && window.innerWidth > 800 && getSidebarPreference()) {
        dispatch(menuAutoResize(true));
      }
    }, 300);

    // Added event listener for window resize
    window.addEventListener("resize", debounceSize);

    // We remove the listener on component unmount
    return () => window.removeEventListener("resize", debounceSize);
  });

  const consoleAdminRoutes: IRouteRule[] = [
    {
      component: ObjectBrowser,
      path: IAM_PAGES.OBJECT_BROWSER_VIEW,
      forceDisplay: true,
      customPermissionFnc: () => {
        const path = window.location.pathname;
        const resource = path.match(/browser\/(.*)\//);
        return (
          resource &&
          resource.length > 0 &&
          hasPermission(
            resource[1],
            IAM_PAGES_PERMISSIONS[IAM_PAGES.OBJECT_BROWSER_VIEW],
          )
        );
      },
    },
    {
      component: Buckets,
      path: IAM_PAGES.BUCKETS,
    },
    {
      component: Users,
      path: IAM_PAGES.USERS,
    },
    {
      component: ServerSettings,
      path: IAM_PAGES.SETTINGS,
    },
    {
      component: License,
      path: IAM_PAGES.LICENSE,
      forceDisplay: true,
    },
  ];

  const allowedRoutes = consoleAdminRoutes.filter((route: any) =>
    obOnly
      ? route.path.includes("browser")
      : (route.forceDisplay ||
          (route.customPermissionFnc
            ? route.customPermissionFnc()
            : hasPermission(
                CONSOLE_UI_RESOURCE,
                IAM_PAGES_PERMISSIONS[route.path],
              ))) &&
        !route.fsHidden,
  );

  if (session?.status !== "ok") {
    return null;
  }

  return (
    <div className="flex">
      {!hideMenu && <MenuWrapper />}
      <main className="relative flex h-dvh min-w-0 flex-1 flex-col overflow-auto bg-background">
        {loadingProgress < 100 && (
          <Progress
            label="Loading"
            value={loadingProgress}
            className="absolute inset-x-0 top-0 z-40 h-1"
          />
        )}
        {createBucketOpen && <AddBucketModal />}
        <MainError />
        {snackBarMessage.type !== "error" && snackBarMessage.message !== "" && (
          <Toast
            message={snackBarMessage.message}
            seconds={5}
            onClose={() => dispatch(setSnackBarMessage(""))}
          />
        )}
        <Suspense fallback={<LoadingComponent />}>
          <ObjectManager />
        </Suspense>
        <Routes>
          {allowedRoutes.map((route: any) => (
            <Route
              key={route.path}
              path={`${route.path}/*`}
              element={
                <Suspense fallback={<LoadingComponent />}>
                  <route.component {...route.props} />
                </Suspense>
              }
            />
          ))}
          <Route
            path={"*"}
            element={
              <Fragment>
                {allowedRoutes.length > 0 ? (
                  <Navigate to={allowedRoutes[0].path} />
                ) : (
                  <Fragment />
                )}
              </Fragment>
            }
          />
        </Routes>
      </main>
    </div>
  );
};

export default Console;
