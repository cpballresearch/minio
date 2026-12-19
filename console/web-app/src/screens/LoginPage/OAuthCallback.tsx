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

import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import LoadingComponent from "../../common/LoadingComponent";
import { Alert } from "../../components/ui/alert";
import { Button } from "../../components/ui/button";
import { useAppDispatch } from "../../store";
import { userLogged } from "../../systemSlice";
import { getTargetPath } from "./Login";

// The OpenID provider sends people back to this page
const OAuthCallback = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sent = useRef<boolean>(false); // a code works only once
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (sent.current) {
      return;
    }
    sent.current = true;
    const code = params.get("code");
    const state = params.get("state");
    if (!code || !state) {
      setError(
        params.get("error_description") ||
          params.get("error") ||
          "The sign-in provider did not send an answer",
      );
      return;
    }
    api.login
      .loginOauth2Auth({ code, state }, { format: "json" })
      .then(() => {
        dispatch(userLogged(true));
        localStorage.setItem("userLoggedIn", "");
        // Sign out uses this to sign out at the provider too
        localStorage.setItem("auth-state", state);
        navigate(getTargetPath(), { replace: true });
      })
      .catch((err) => setError(errorText(errorToHandler(err.error))));
  }, [params, dispatch, navigate]);

  if (error === "") {
    return <LoadingComponent />;
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-page">
      <div className="w-full max-w-sm rounded-lg border bg-surface p-6 shadow-md">
        <Alert variant="danger" title="You are not signed in">
          {error}
        </Alert>
        <Button
          id="back-to-login"
          className="mt-4 w-full"
          onClick={() => navigate("/login", { replace: true })}
        >
          Back to sign in
        </Button>
      </div>
    </main>
  );
};

export default OAuthCallback;
