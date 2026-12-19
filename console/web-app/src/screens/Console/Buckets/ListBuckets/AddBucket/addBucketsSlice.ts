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

import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { addBucketAsync } from "./addBucketThunks";
import { ApiError } from "api/consoleApi";

interface AddBucketState {
  loading: boolean;
  addBucketOpen: boolean;
  name: string;
  locking: boolean;
  navigateTo: string;
  error: ApiError | null;
}

const initialState: AddBucketState = {
  loading: false,
  addBucketOpen: false,
  name: "",
  locking: false,
  navigateTo: "",
  error: null,
};

const addBucketsSlice = createSlice({
  name: "addBuckets",
  initialState,
  reducers: {
    setAddBucketOpen: (state, action: PayloadAction<boolean>) => {
      state.addBucketOpen = action.payload;
    },
    setName: (state, action: PayloadAction<string>) => {
      state.name = action.payload;
    },
    setLocking: (state, action: PayloadAction<boolean>) => {
      state.locking = action.payload;
    },
    resetForm: (state) => {
      state.name = "";
      state.locking = false;
      state.loading = false;
      state.navigateTo = "";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addBucketAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addBucketAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as ApiError;
      })
      .addCase(addBucketAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        if (action.payload) {
          state.navigateTo = action.payload.data.bucketName
            ? `/browser/${action.payload.data.bucketName}`
            : `/browser`;
        }
      });
  },
});

export const { setName, setLocking, setAddBucketOpen, resetForm } =
  addBucketsSlice.actions;

export default addBucketsSlice.reducer;
