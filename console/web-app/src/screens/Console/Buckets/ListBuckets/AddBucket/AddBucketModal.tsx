// This file is part of MinIO Console Server
// Copyright (c) 2025 MinIO, Inc.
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
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { AppState, useAppDispatch } from "../../../../../store";
import { setErrorSnackMessage, setHelpName } from "../../../../../systemSlice";
import {
  resetForm,
  setAddBucketOpen,
  setLocking,
  setName,
} from "./addBucketsSlice";
import { addBucketAsync } from "./addBucketThunks";
import { api } from "../../../../../api";
import { errorToHandler } from "../../../../../api/errors";
import { Alert } from "../../../../../components/ui/alert";
import { Button } from "../../../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../../../components/ui/dialog";
import { Input, Switch } from "../../../../../components/ui/field";

const NAME_RULE =
  "Use 3 to 63 characters: lowercase letters, numbers, dots and hyphens. Start and end with a letter or number.";

const nameError = (name: string, existing: string[]) => {
  if (existing.includes(name)) {
    return "A bucket with this name already exists.";
  }
  const valid =
    /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(name) &&
    !/\.-|-\.|\.\./.test(name) &&
    !/^(\d+\.){3}\d+$/.test(name) &&
    !name.startsWith("xn--") &&
    !name.endsWith("-s3alias");
  return valid ? "" : `This name is not allowed. ${NAME_RULE}`;
};

const AddBucketModal = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    name,
    locking,
    loading,
    error: addError,
    navigateTo,
  } = useSelector((state: AppState) => state.addBucket);
  const [existing, setExisting] = useState<string[]>([]);

  const invalid = nameError(name, existing);

  useEffect(() => {
    dispatch(resetForm());
    dispatch(setHelpName("add_bucket"));
    api.buckets
      .listBuckets()
      .then((res) => setExisting((res.data.buckets || []).map((b) => b.name)))
      .catch((err) => {
        dispatch(setErrorSnackMessage(errorToHandler(err.error)));
      });
  }, [dispatch]);

  useEffect(() => {
    if (navigateTo !== "") {
      const goTo = `${navigateTo}`;
      dispatch(setAddBucketOpen(false));
      dispatch(resetForm());
      navigate(goTo);
    }
  }, [navigateTo, navigate, dispatch]);

  return (
    <Dialog
      title="Create bucket"
      onClose={() => {
        dispatch(setAddBucketOpen(false));
      }}
    >
      <form
        noValidate
        autoComplete="off"
        className="flex min-h-0 flex-col"
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (invalid === "" && !loading) {
            dispatch(addBucketAsync());
          }
        }}
      >
        <DialogBody>
          <Input
            id="bucket-name"
            label="Bucket name"
            value={name}
            autoFocus
            required
            hint={NAME_RULE}
            error={name === "" ? "" : invalid}
            onChange={(e) => dispatch(setName(e.target.value))}
          />
          <Switch
            id="bucket-locking"
            label="Allow file locking"
            hint="Needed if nobody may delete or change files for a set time. You cannot turn this on or off later. Old versions are kept."
            checked={locking}
            onChange={(value) => dispatch(setLocking(value))}
          />
          {addError && (
            <Alert variant="danger" title="Bucket not created">
              {errorToHandler(addError).errorMessage ||
                "The bucket could not be created"}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            id="clear"
            variant="outline"
            disabled={loading}
            onClick={() => dispatch(resetForm())}
          >
            Clear
          </Button>
          <Button
            id="create-bucket"
            type="submit"
            loading={loading}
            disabled={invalid !== ""}
          >
            Create bucket
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default AddBucketModal;
