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
import { useSelector } from "react-redux";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/field";
import { AppState, useAppDispatch } from "../../store";
import { setAccessKey, setSecretKey } from "./loginSlice";
import { doLoginAsync } from "./loginThunks";

const StrategyForm = () => {
  const dispatch = useAppDispatch();
  const { accessKey, secretKey, loginSending } = useSelector(
    (state: AppState) => state.login,
  );

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        dispatch(doLoginAsync());
      }}
    >
      <Input
        id="accessKey"
        name="accessKey"
        label="Username"
        value={accessKey}
        autoFocus
        autoComplete="username"
        disabled={loginSending}
        onChange={(e) => dispatch(setAccessKey(e.target.value))}
      />
      <Input
        id="secretKey"
        name="secretKey"
        type="password"
        label="Password"
        value={secretKey}
        autoComplete="current-password"
        disabled={loginSending}
        onChange={(e) => dispatch(setSecretKey(e.target.value))}
      />
      <Button
        id="do-login"
        type="submit"
        className="mt-2 w-full"
        loading={loginSending}
        disabled={accessKey === "" || secretKey === ""}
      >
        {loginSending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
};

export default StrategyForm;
