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

import React, { useState } from "react";
import { DateTime } from "luxon";
import { useSelector } from "react-redux";
import { AppState, useAppDispatch } from "../../../../../../store";
import { Button } from "../../../../../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../../../../components/ui/dialog";
import { Input, Switch } from "../../../../../../components/ui/field";
import {
  resetRewind,
  setReloadObjectsList,
  setRewindEnable,
} from "../../../../ObjectBrowser/objectBrowserSlice";

interface IRewindEnable {
  closeModalAndRefresh: () => void;
  open: boolean;
  bucketName: string;
}

const INPUT_FORMAT = "yyyy-MM-dd'T'HH:mm";

const RewindEnable = ({
  closeModalAndRefresh,
  open,
  bucketName,
}: IRewindEnable) => {
  const dispatch = useAppDispatch();

  const { rewindEnabled, dateToRewind } = useSelector(
    (state: AppState) => state.objectBrowser.rewind,
  );

  const [active, setActive] = useState<boolean>(true);
  const [date, setDate] = useState<string>(
    (rewindEnabled && dateToRewind
      ? DateTime.fromISO(dateToRewind)
      : DateTime.now()
    ).toFormat(INPUT_FORMAT),
  );

  const apply = () => {
    if (active) {
      dispatch(
        setRewindEnable({
          state: true,
          bucket: bucketName,
          dateRewind: DateTime.fromISO(date).toISO(),
        }),
      );
    } else {
      dispatch(resetRewind());
    }
    dispatch(setReloadObjectsList(true));
    closeModalAndRefresh();
  };

  if (!open) {
    return null;
  }

  return (
    <Dialog
      title={`Rewind - ${bucketName}`}
      description="See the files as they were at an earlier time. Nothing in the bucket changes."
      onClose={closeModalAndRefresh}
    >
      <DialogBody>
        {rewindEnabled && (
          <Switch
            id="status"
            label="Rewind"
            hint="Turn off to go back to the current files."
            checked={active}
            onChange={setActive}
          />
        )}
        <Input
          id="rewind-selector"
          type="datetime-local"
          label="Rewind to"
          disabled={!active}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </DialogBody>
      <DialogFooter>
        <Button id="cancel" variant="outline" onClick={closeModalAndRefresh}>
          Cancel
        </Button>
        <Button
          id="rewind-apply-button"
          disabled={active && !date}
          onClick={apply}
        >
          {active ? "Show Rewind Data" : "Show Current Data"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

export default RewindEnable;
