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

import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import Brand from "../../common/Brand";
import { CircuitBackground } from "../../common/Circuit";
import LoadingComponent from "../../common/LoadingComponent";
import { Alert } from "../../components/ui/alert";
import { Button, buttonVariants } from "../../components/ui/button";
import { cn } from "../../components/ui/cn";
import { loginStrategyType } from "./login.types";
import MainError from "../Console/Common/MainError/MainError";
import { AppState, useAppDispatch } from "../../store";
import { useSelector } from "react-redux";
import { getFetchConfigurationAsync } from "./loginThunks";
import { resetForm } from "./loginSlice";
import StrategyForm from "./StrategyForm";
import { setHelpName } from "../../systemSlice";

export const getTargetPath = () => {
  let targetPath = "/browser";
  if (
    localStorage.getItem("redirect-path") &&
    localStorage.getItem("redirect-path") !== ""
  ) {
    targetPath = `${localStorage.getItem("redirect-path")}`;
    localStorage.setItem("redirect-path", "");
  }
  return targetPath;
};

const Login = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const loginStrategy = useSelector(
    (state: AppState) => state.login.loginStrategy,
  );
  const loadingFetchConfiguration = useSelector(
    (state: AppState) => state.login.loadingFetchConfiguration,
  );
  const navigateTo = useSelector((state: AppState) => state.login.navigateTo);

  useEffect(() => {
    if (navigateTo !== "") {
      dispatch(resetForm());
      navigate(navigateTo);
    }
  }, [navigateTo, dispatch, navigate]);

  useEffect(() => {
    if (loadingFetchConfiguration) {
      dispatch(getFetchConfigurationAsync());
    }
  }, [loadingFetchConfiguration, dispatch]);

  useEffect(() => {
    dispatch(setHelpName("login"));
  }, [dispatch]);

  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-background p-page">
      <CircuitBackground />
      <MainError />
      <div className="w-full max-w-sm rounded-lg border bg-surface p-6 shadow-md">
        <Brand className="h-14" />
        <h1 className="mb-6 mt-2 font-sans text-foreground-muted">
          Sign in to open your files
        </h1>
        {loginStrategy.loginStrategy === loginStrategyType.form ? (
          <>
            <StrategyForm />
            {(loginStrategy.redirectRules || []).length > 0 && (
              <div className="mt-4 flex flex-col gap-2 border-t pt-4">
                {loginStrategy.redirectRules?.map((rule) => (
                  <a
                    key={rule.redirect}
                    href={rule.redirect}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full no-underline hover:bg-surface-muted",
                    )}
                  >
                    Sign in with {rule.displayName}
                  </a>
                ))}
              </div>
            )}
          </>
        ) : loadingFetchConfiguration ? (
          <LoadingComponent />
        ) : (
          <Alert
            variant="danger"
            title="The server cannot be reached"
            action={
              <Button
                id="retry"
                variant="outline"
                icon={RefreshCw}
                onClick={() => {
                  dispatch(getFetchConfigurationAsync());
                }}
              >
                Try again
              </Button>
            }
          >
            Check your connection, then try again.
          </Alert>
        )}
      </div>
      <footer className="flex max-w-sm flex-col items-center gap-2 text-center text-xs text-foreground-muted">
        <p>
          S3-compatible object storage. CPB S3 is based on MinIO and licensed
          under GNU AGPL v3.
        </p>
        <p className="flex gap-4">
          <a
            href="https://docs.min.io/community/minio-object-store/index.html?ref=con"
            target="_blank"
            rel="noopener"
            className="py-2 text-primary"
          >
            Documentation
          </a>
          <a
            href="https://github.com/cpballresearch/minio"
            target="_blank"
            rel="noopener"
            className="py-2 text-primary"
          >
            GitHub
          </a>
        </p>
      </footer>
    </main>
  );
};

export default Login;
