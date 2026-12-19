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

import React, { Fragment, useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import {
  Package,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  UserCog,
} from "lucide-react";
import { api } from "api";
import { errorToHandler } from "api/errors";
import {
  Bucket,
  ManagedUser,
  ManagedUserRole,
  PublicAccess,
} from "../../../api/consoleApi";
import { niceBytesInt } from "../../../common/utils";
import { AppState, useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import useWindowWidth from "../Common/Hooks/useWindowWidth";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import { Alert } from "../../../components/ui/alert";
import { Badge, BadgeList } from "../../../components/ui/badge";
import { Button, IconButton } from "../../../components/ui/button";
import { cn } from "../../../components/ui/cn";
import { EmptyState, ListSkeleton } from "../../../components/ui/states";
import { Table, Td, Th, Tr } from "../../../components/ui/table";
import { setAddBucketOpen } from "./ListBuckets/AddBucket/addBucketsSlice";
import DeleteBucketModal from "./ListBuckets/DeleteBucketModal";
import BucketAccessModal from "./BucketAccessModal";
import BucketSettings from "./BucketSettings";

const Buckets = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const narrow = useWindowWidth() < 1024;
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [publicAccess, setPublicAccess] = useState<
    Record<string, PublicAccess["access"] | "unknown">
  >({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [sharing, setSharing] = useState<string>("");
  const [deleting, setDeleting] = useState<string>("");

  const loadingSidebar = useSelector(
    (state: AppState) => state.system.loadBucketsListing,
  );

  const load = useCallback(() => {
    setError("");
    Promise.all([api.buckets.listBuckets(), api.users.listManagedUsers()])
      .then(([bucketsRes, usersRes]) => {
        const list = bucketsRes.data.buckets || [];
        setBuckets(list);
        setUsers(usersRes.data.users || []);
        // shortcut: one request per bucket, add a combined endpoint at hundreds of buckets
        return Promise.all(
          list.map((b) =>
            api.buckets
              .getPublicAccess(b.name)
              .then((res) => [b.name, res.data.access])
              .catch(() => [b.name, "unknown"]),
          ),
        ).then((entries) => setPublicAccess(Object.fromEntries(entries)));
      })
      .catch((err) =>
        setError(
          errorToHandler(err.error).errorMessage ||
            "Buckets could not be loaded",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  // The sidebar list reloads after a bucket is created or deleted, so follow it
  useEffect(() => {
    if (!loadingSidebar) {
      load();
    }
  }, [loadingSidebar, load]);

  const visibility = (bucket: Bucket) => {
    switch (publicAccess[bucket.name]) {
      case "private":
        return <Badge>Private</Badge>;
      case "view":
        return <Badge variant="warning">Public</Badge>;
      case "custom":
        return <Badge variant="warning">Custom</Badge>;
      case "unknown":
        return <Badge>Unknown</Badge>;
      default:
        return null; // still loading
    }
  };

  const sharedWith = (bucket: Bucket) => {
    const names = users
      .filter(
        (u) =>
          u.role === ManagedUserRole.User &&
          u.buckets?.some((g) => g.bucket === bucket.name),
      )
      .map((u) => u.name || "");
    return names.length > 0 ? (
      <BadgeList items={names} />
    ) : (
      <span className="text-foreground-muted">Admins only</span>
    );
  };

  const files = (bucket: Bucket) => (bucket.objects || 0).toLocaleString();

  const createButton = (id: string) => (
    <Button
      id={id}
      icon={Plus}
      onClick={() => dispatch(setAddBucketOpen(true))}
    >
      Create bucket
    </Button>
  );

  const openLink = (bucket: Bucket) => (
    <Link
      to={`/browser/${bucket.name}`}
      className={cn(
        "break-words text-foreground no-underline hover:text-primary",
        // On a card the link covers everything, so a tap anywhere opens the bucket
        narrow && "after:absolute after:inset-0 after:content-['']",
      )}
    >
      {bucket.name}
    </Link>
  );

  const actions = (bucket: Bucket) => (
    <span className="relative z-10 flex items-center justify-end gap-1">
      <Button
        id={`manage-access-${bucket.name}`}
        variant="outline"
        icon={UserCog}
        aria-label={`Manage access to ${bucket.name}`}
        onClick={() => setSharing(bucket.name)}
      >
        Manage access
      </Button>
      <IconButton
        icon={Settings}
        tooltip="Settings"
        label={`Settings of ${bucket.name}`}
        onClick={() => navigate(`/buckets/${bucket.name}/settings`)}
      />
      <IconButton
        icon={Trash2}
        tooltip="Delete"
        label={`Delete ${bucket.name}`}
        variant="dangerGhost"
        onClick={() => setDeleting(bucket.name)}
      />
    </span>
  );

  const list = () => {
    if (loading) {
      return <ListSkeleton label="Loading buckets" />;
    }
    if (buckets.length === 0) {
      // After a failed load only the error is shown
      return error === "" ? (
        <EmptyState
          icon={Package}
          title="No buckets yet"
          action={createButton("create-first-bucket")}
        >
          A bucket is a place for files. Create one to start uploading.
        </EmptyState>
      ) : null;
    }
    if (narrow) {
      return (
        <ul className="flex flex-col gap-3">
          {buckets.map((bucket) => (
            <li
              key={bucket.name}
              className="relative flex flex-col gap-3 rounded-lg border bg-surface p-card shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="min-w-0 text-base font-semibold">
                  {openLink(bucket)}
                </h2>
                {visibility(bucket)}
              </div>
              <p className="text-foreground-muted">
                {files(bucket)} files, {niceBytesInt(bucket.size || 0)}
              </p>
              <div>
                <p className="mb-1 text-xs text-foreground-muted">
                  Users with access
                </p>
                {sharedWith(bucket)}
              </div>
              {actions(bucket)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th className="text-right">Files</Th>
            <Th className="text-right">Size</Th>
            <Th>Visibility</Th>
            <Th>Users with access</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((bucket) => (
            <Tr
              key={bucket.name}
              className="cursor-pointer"
              onClick={(e) => {
                if (!(e.target as Element).closest("a, button")) {
                  navigate(`/browser/${bucket.name}`);
                }
              }}
            >
              <Td className="font-medium">{openLink(bucket)}</Td>
              <Td className="text-right tabular-nums">{files(bucket)}</Td>
              <Td className="whitespace-nowrap text-right tabular-nums">
                {niceBytesInt(bucket.size || 0)}
              </Td>
              <Td>{visibility(bucket)}</Td>
              <Td>{sharedWith(bucket)}</Td>
              <Td>{actions(bucket)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    );
  };

  return (
    <Fragment>
      <PageHeaderWrapper label="Buckets" />
      <div className="flex flex-1 flex-col gap-5 bg-background p-page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-foreground-muted">
            Choose who can open each bucket.
          </p>
          {createButton("create-bucket-page")}
        </div>
        {error !== "" && (
          <Alert
            variant="danger"
            title="Buckets could not be loaded"
            action={
              <Button
                variant="outline"
                icon={RefreshCw}
                onClick={() => {
                  setLoading(true);
                  load();
                }}
              >
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {list()}
      </div>
      {sharing !== "" && (
        <BucketAccessModal
          bucketName={sharing}
          onClose={() => setSharing("")}
          onSaved={() => {
            dispatch(setSnackBarMessage(`Access to "${sharing}" saved`));
            setSharing("");
            load();
          }}
        />
      )}
      {deleting !== "" && (
        <DeleteBucketModal
          bucketName={deleting}
          returnTo="/buckets"
          onClose={() => setDeleting("")}
        />
      )}
    </Fragment>
  );
};

const BucketRoutes = () => (
  <Routes>
    <Route path=":bucketName/settings" element={<BucketSettings />} />
    <Route path="*" element={<Buckets />} />
  </Routes>
);

export default BucketRoutes;
