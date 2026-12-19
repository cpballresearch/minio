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

import React, { Fragment, useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Trash2 } from "lucide-react";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import {
  BucketNotification,
  BucketReplicationRule,
  BucketSettings as Settings,
  HttpResponse,
  SetBucketSettingsRequest,
} from "../../../api/consoleApi";
import { IAM_PAGES } from "../../../common/SecureComponent/permissions";
import { useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import { Alert } from "../../../components/ui/alert";
import { Badge } from "../../../components/ui/badge";
import { Button, IconButton } from "../../../components/ui/button";
import { ConfirmDialog } from "../../../components/ui/dialog";
import {
  Checkbox,
  Input,
  RadioGroup,
  Select,
  Switch,
} from "../../../components/ui/field";
import { ListSkeleton } from "../../../components/ui/states";
import { Tabs } from "../../../components/ui/tabs";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import SettingsCard from "../Common/SettingsCard";
import { targetLabel } from "../Settings/connections";

const UNITS = [
  { value: String(1024 ** 2), label: "MiB" },
  { value: String(1024 ** 3), label: "GiB" },
  { value: String(1024 ** 4), label: "TiB" },
];

const EVENTS = [
  { value: "s3:ObjectCreated:*", label: "A file is added or changed" },
  { value: "s3:ObjectRemoved:*", label: "A file is deleted" },
  { value: "s3:ObjectAccessed:*", label: "A file is opened" },
];

const wholeNumber = (text: string, max = 36500) =>
  /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= max;

const daysText = (days?: number) => (days ? String(days) : "");

type Save = (
  request: () => Promise<HttpResponse<Settings, any>>,
  message: string,
) => Promise<void>;

interface SectionProps {
  settings: Settings;
  save: Save;
  bucket: string;
}

const change = (
  { save, bucket }: SectionProps,
  request: SetBucketSettingsRequest,
  message: string,
) => save(() => api.buckets.setBucketSettings(bucket, request), message);

const Versioning = (props: SectionProps) => {
  const current = props.settings.versioning === "on";
  const [on, setOn] = useState<boolean>(current);
  const locked =
    props.settings.locking || (props.settings.replication || []).length > 0;
  return (
    <SettingsCard
      id="versioning"
      title="Old versions"
      description="Keep the old version when someone changes or deletes a file, so you can restore it. Old versions use storage."
      disabled={on === current}
      onSave={() =>
        change(
          props,
          { section: "versioning", versioning: on },
          on ? "Old versions are kept" : "New changes no longer keep versions",
        )
      }
    >
      <Switch
        id="versioning-on"
        label="Keep old versions"
        hint={
          current && locked
            ? "File locking and copies to another server need this. It must stay on."
            : undefined
        }
        checked={on}
        onChange={(value) => setOn(current && locked ? true : value)}
      />
      {current && !on && (
        <Alert variant="warning">
          Versions that exist now stay. After this, a changed or deleted file
          cannot be restored.
        </Alert>
      )}
    </SettingsCard>
  );
};

const Quota = (props: SectionProps) => {
  const saved = props.settings.quota || 0;
  const savedUnit =
    [...UNITS].reverse().find((u) => saved > 0 && saved % Number(u.value) === 0)
      ?.value || (saved > 0 ? UNITS[0].value : UNITS[1].value);
  const [limited, setLimited] = useState<boolean>(saved > 0);
  const [size, setSize] = useState<string>(
    saved > 0 ? String(Math.round(saved / Number(savedUnit))) : "",
  );
  const [unit, setUnit] = useState<string>(savedUnit);

  const valid = wholeNumber(size, 1000000);
  const quota = limited && valid ? Number(size) * Number(unit) : 0;
  return (
    <SettingsCard
      id="quota"
      title="Storage limit"
      description="Uploads are refused when the bucket is full. The server counts the size from time to time, so a bucket can go a little over the limit."
      disabled={(limited && !valid) || quota === saved}
      onSave={() =>
        change(
          props,
          { section: "quota", quota },
          quota > 0 ? "Storage limit saved" : "Storage limit removed",
        )
      }
    >
      <Switch
        id="quota-on"
        label="Limit the size of this bucket"
        checked={limited}
        onChange={setLimited}
      />
      {limited && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <Input
              id="quota-size"
              label="Largest size"
              inputMode="numeric"
              value={size}
              error={size !== "" && !valid ? "Enter a whole number" : ""}
              onChange={(e) => setSize(e.target.value)}
            />
          </div>
          <Select
            id="quota-unit"
            label="Unit"
            options={UNITS}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
        </div>
      )}
    </SettingsCard>
  );
};

const Cleanup = (props: SectionProps) => {
  const { settings } = props;
  const [files, setFiles] = useState<string>(daysText(settings.cleanupDays));
  const [old, setOld] = useState<string>(
    daysText(settings.cleanupOldVersionsDays),
  );
  const invalid = (text: string) => text !== "" && !wholeNumber(text);
  const versioned = settings.versioning !== "off";
  const days = Number(files) || 0;
  const oldDays = Number(old) || 0;
  return (
    <SettingsCard
      id="cleanup"
      title="Automatic cleanup"
      description="Delete files after a number of days. The server checks from time to time, so a file can stay a little longer."
      disabled={
        invalid(files) ||
        invalid(old) ||
        (days === (settings.cleanupDays || 0) &&
          oldDays === (settings.cleanupOldVersionsDays || 0))
      }
      confirm={
        days > 0 || oldDays > 0
          ? {
              title: "Turn on automatic cleanup?",
              label: "Turn on cleanup",
              text: (
                <>
                  {days > 0 && (
                    <p>
                      Files in {props.bucket} are deleted {days} days after
                      upload. This includes files that are there now.
                    </p>
                  )}
                  {days > 0 && !versioned && (
                    <p>Deleted files cannot be restored.</p>
                  )}
                  {oldDays > 0 && (
                    <p>
                      Old versions are deleted for good {oldDays} days after
                      they were replaced.
                    </p>
                  )}
                </>
              ),
            }
          : undefined
      }
      onSave={() =>
        change(
          props,
          {
            section: "cleanup",
            cleanupDays: days,
            cleanupOldVersionsDays: oldDays,
          },
          days > 0 || oldDays > 0
            ? "Automatic cleanup saved"
            : "Automatic cleanup is off",
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="cleanup-days"
          label="Delete files after (days)"
          inputMode="numeric"
          value={files}
          hint={
            versioned
              ? "Empty means never. The file becomes an old version first."
              : "Empty means never."
          }
          error={invalid(files) ? "Enter a whole number of days" : ""}
          onChange={(e) => setFiles(e.target.value)}
        />
        {versioned && (
          <Input
            id="cleanup-old-days"
            label="Delete old versions after (days)"
            inputMode="numeric"
            value={old}
            hint="Empty means never. Counted from the day the version was replaced."
            error={invalid(old) ? "Enter a whole number of days" : ""}
            onChange={(e) => setOld(e.target.value)}
          />
        )}
      </div>
      {!!settings.otherCleanupRules && (
        <p className="text-foreground-muted">
          This bucket also has {settings.otherCleanupRules} cleanup rules from
          another tool. They stay active.
        </p>
      )}
    </SettingsCard>
  );
};

const Retention = (props: SectionProps) => {
  const { settings } = props;
  const saved = (settings.retentionMode || "") as "" | Mode;
  type Mode = "GOVERNANCE" | "COMPLIANCE";
  const [mode, setMode] = useState<"" | Mode>(saved);
  const [days, setDays] = useState<string>(daysText(settings.retentionDays));

  if (!settings.locking) {
    return (
      <SettingsCard
        id="retention"
        title="File locking"
        badge={<Badge>Not available</Badge>}
        description="This bucket was created without file locking, and the server cannot add it later. Create a new bucket with “Allow file locking” turned on."
      />
    );
  }
  const valid = mode === "" || wholeNumber(days);
  return (
    <SettingsCard
      id="retention"
      title="File locking"
      description="Nobody can delete or change a new file until its lock ends. Files uploaded before you turn this on are not locked."
      disabled={
        !valid ||
        (mode === saved &&
          (mode === "" || Number(days) === settings.retentionDays))
      }
      confirm={
        mode === "COMPLIANCE"
          ? {
              title: "Use the strict lock?",
              label: "Use strict lock",
              text: (
                <p>
                  Each new file in {props.bucket} is locked for {days} days. No
                  one can remove or shorten that lock, not even an admin. The
                  files use storage until the lock ends.
                </p>
              ),
            }
          : undefined
      }
      onSave={() =>
        change(
          props,
          {
            section: "retention",
            retentionMode: mode,
            retentionDays: mode === "" ? 0 : Number(days),
          },
          mode === ""
            ? "New files are no longer locked"
            : "New files are now locked",
        )
      }
    >
      <RadioGroup
        name="retention-mode"
        label="Lock new files"
        value={mode}
        options={[
          { value: "", label: "Off" },
          { value: "GOVERNANCE", label: "Normal" },
          { value: "COMPLIANCE", label: "Strict" },
        ]}
        onChange={setMode}
      />
      <p className="text-xs text-foreground-muted">
        {mode === "" &&
          "Turning this off does not unlock files that are locked now."}
        {mode === "GOVERNANCE" &&
          "Admins can still remove this lock with a special tool."}
        {mode === "COMPLIANCE" &&
          "Nobody can remove this lock, not even an admin."}
      </p>
      {mode !== "" && (
        <div className="max-w-xs">
          <Input
            id="retention-days"
            label="Lock for (days)"
            inputMode="numeric"
            value={days}
            error={days !== "" && !valid ? "Enter a whole number of days" : ""}
            onChange={(e) => setDays(e.target.value)}
          />
        </div>
      )}
    </SettingsCard>
  );
};

const Encryption = (props: SectionProps) => {
  const { settings } = props;
  const saved = settings.encryption || "none";
  const [type, setType] = useState(saved);
  const [key, setKey] = useState<string>(settings.encryptionKey || "");

  if (!settings.encryptionReady && saved === "none") {
    return (
      <SettingsCard
        id="encryption"
        title="Encryption"
        badge={<Badge>Not available</Badge>}
        description={
          <>
            The server needs a key system first.{" "}
            <Link to={`${IAM_PAGES.SETTINGS}?tab=encryption`}>
              See how to set it up
            </Link>
          </>
        }
      />
    );
  }
  return (
    <SettingsCard
      id="encryption"
      title="Encryption"
      description="Encrypt new files on the disk. Files that are there now are not changed."
      disabled={
        type === saved && (type !== "SSE-KMS" || key === settings.encryptionKey)
      }
      onSave={() =>
        change(
          props,
          { section: "encryption", encryption: type, encryptionKey: key },
          type === "none"
            ? "New files are no longer encrypted"
            : "New files are now encrypted",
        )
      }
    >
      <RadioGroup
        name="encryption-type"
        label="Encrypt new files"
        value={type}
        options={[
          { value: "none", label: "Off" },
          { value: "SSE-S3", label: "Server key" },
          { value: "SSE-KMS", label: "Own key" },
        ]}
        onChange={setType}
      />
      {type === "SSE-KMS" && (
        <div className="max-w-md">
          <Input
            id="encryption-key"
            label="Key name"
            hint="The name of a key in your key system."
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        </div>
      )}
      {type !== "none" && (
        <Alert variant="warning">
          If you lose the key system, nobody can read the encrypted files.
        </Alert>
      )}
    </SettingsCard>
  );
};

const Notifications = ({ settings, save, bucket }: SectionProps) => {
  const targets = settings.notificationTargets || [];
  const [target, setTarget] = useState<string>(targets[0] || "");
  const [events, setEvents] = useState<string[]>([EVENTS[0].value]);
  const [prefix, setPrefix] = useState<string>("");
  const [suffix, setSuffix] = useState<string>("");
  const [removing, setRemoving] = useState<BucketNotification | null>(null);
  const list = settings.notifications || [];

  return (
    <>
      <RuleList
        title="Apps that are told"
        empty="No app is told when files change."
        items={list.map((item) => ({
          key: item.id || "",
          title: targetLabel(item.target || ""),
          text: [
            (item.events || [])
              .map((e) => EVENTS.find((o) => o.value === e)?.label || e)
              .join(", "),
            item.prefix && `names that start with ${item.prefix}`,
            item.suffix && `names that end with ${item.suffix}`,
          ]
            .filter(Boolean)
            .join("; "),
          onRemove: () => setRemoving(item),
        }))}
      />
      {targets.length === 0 ? (
        <SettingsCard
          id="notification"
          title="Tell an app"
          description={
            <>
              First connect an app such as a webhook, Kafka or MySQL.{" "}
              <Link to={`${IAM_PAGES.SETTINGS}?tab=notifications`}>
                Connect an app
              </Link>
            </>
          }
        />
      ) : (
        <SettingsCard
          id="notification"
          title="Tell an app"
          description="The server sends a message to the app when this happens in the bucket."
          saveLabel="Add"
          disabled={events.length === 0}
          onSave={() =>
            save(
              () =>
                api.buckets.addBucketNotification(bucket, {
                  target,
                  events,
                  prefix,
                  suffix,
                }),
              "Notification added",
            )
          }
        >
          <Select
            id="notification-target"
            label="App"
            options={targets.map((arn) => ({
              value: arn,
              label: targetLabel(arn),
            }))}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1.5 p-0 font-medium">When</legend>
            {EVENTS.map((event) => (
              <Checkbox
                key={event.value}
                label={event.label}
                checked={events.includes(event.value)}
                onChange={(e) =>
                  setEvents(
                    e.target.checked
                      ? [...events, event.value]
                      : events.filter((v) => v !== event.value),
                  )
                }
              />
            ))}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="notification-prefix"
              label="Only names that start with"
              hint="Optional, such as invoices/"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
            />
            <Input
              id="notification-suffix"
              label="Only names that end with"
              hint="Optional, such as .pdf"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
            />
          </div>
        </SettingsCard>
      )}
      {removing && (
        <RemoveDialog
          title="Remove this notification?"
          label="Remove"
          text={`${targetLabel(removing.target || "")} is no longer told about this bucket.`}
          onClose={() => setRemoving(null)}
          onRemove={() =>
            save(
              () =>
                api.buckets.removeBucketNotification(bucket, {
                  id: removing.id || "",
                }),
              "Notification removed",
            )
          }
        />
      )}
    </>
  );
};

const EMPTY_COPY = {
  url: "",
  bucket: "",
  accessKey: "",
  secretKey: "",
  prefix: "",
};

const Replication = ({ settings, save, bucket }: SectionProps) => {
  const [form, setForm] = useState(EMPTY_COPY);
  const [existingFiles, setExistingFiles] = useState<boolean>(true);
  const [deletes, setDeletes] = useState<boolean>(false);
  const [removing, setRemoving] = useState<BucketReplicationRule | null>(null);
  const list = settings.replication || [];

  const field = (
    name: keyof typeof EMPTY_COPY,
    label: string,
    hint?: string,
    type?: string,
  ) => (
    <Input
      id={`copy-${name}`}
      label={label}
      hint={hint}
      type={type}
      autoComplete={type === "password" ? "new-password" : "off"}
      value={form[name]}
      onChange={(e) => setForm({ ...form, [name]: e.target.value })}
    />
  );

  return (
    <>
      <RuleList
        title="Copies"
        empty="Files in this bucket are not copied to another server."
        items={list.map((item) => ({
          key: item.id || "",
          title: `${item.bucket || "Unknown bucket"} on ${item.endpoint || "unknown server"}`,
          text: [
            item.prefix && `only names that start with ${item.prefix}`,
            item.deletes ? "deletes are copied too" : "deletes are not copied",
            !item.enabled && "paused",
          ]
            .filter(Boolean)
            .join("; "),
          onRemove: () => setRemoving(item),
        }))}
      />
      {settings.versioning !== "on" ? (
        <SettingsCard
          id="copy"
          title="Copy to another server"
          description="Turn on “Keep old versions” on the General tab first. Copies need it on both servers."
        />
      ) : (
        <SettingsCard
          id="copy"
          title="Copy to another server"
          description="New files are copied to a bucket on a second S3 server. That bucket must exist there, with old versions turned on."
          saveLabel="Start copying"
          disabled={
            !form.url || !form.bucket || !form.accessKey || !form.secretKey
          }
          onSave={() =>
            save(
              () =>
                api.buckets.addBucketReplication(bucket, {
                  ...form,
                  existingFiles,
                  deletes,
                }),
              "Files are now copied",
            )
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {field(
              "url",
              "Server address",
              "Such as https://backup.example.com:9000",
            )}
            {field("bucket", "Bucket on that server")}
            {field("accessKey", "Username on that server")}
            {field("secretKey", "Password on that server", "", "password")}
            {field(
              "prefix",
              "Only names that start with",
              "Optional, such as invoices/",
            )}
          </div>
          <Checkbox
            label="Also copy the files that are there now"
            checked={existingFiles}
            onChange={(e) => setExistingFiles(e.target.checked)}
          />
          <Checkbox
            label="Also delete on the second server when a file is deleted here"
            checked={deletes}
            onChange={(e) => setDeletes(e.target.checked)}
          />
        </SettingsCard>
      )}
      {removing && (
        <RemoveDialog
          title="Stop copying?"
          label="Stop copying"
          text="New files are no longer copied. Files that are on the second server stay there."
          onClose={() => setRemoving(null)}
          onRemove={() =>
            save(
              () =>
                api.buckets.removeBucketReplication(bucket, {
                  id: removing.id || "",
                }),
              "Copying stopped",
            )
          }
        />
      )}
    </>
  );
};

interface RuleListProps {
  title: string;
  empty: string;
  items: { key: string; title: string; text: string; onRemove: () => void }[];
}

const RuleList = ({ title, empty, items }: RuleListProps) => (
  <section className="rounded-lg border bg-surface shadow-sm">
    <h2 className="p-card pb-2 text-base font-semibold">{title}</h2>
    {items.length === 0 ? (
      <p className="px-card pb-5 text-foreground-muted">{empty}</p>
    ) : (
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-3 px-card py-3">
            <div className="min-w-0 flex-1 break-words">
              <p className="font-medium">{item.title}</p>
              <p className="text-xs text-foreground-muted">{item.text}</p>
            </div>
            <IconButton
              icon={Trash2}
              tooltip="Remove"
              label={`Remove ${item.title}`}
              variant="dangerGhost"
              onClick={item.onRemove}
            />
          </li>
        ))}
      </ul>
    )}
  </section>
);

interface RemoveDialogProps {
  title: string;
  label: string;
  text: string;
  onRemove: () => Promise<void>;
  onClose: () => void;
}

const RemoveDialog = ({
  title,
  label,
  text,
  onRemove,
  onClose,
}: RemoveDialogProps) => {
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  return (
    <ConfirmDialog
      title={title}
      confirmLabel={label}
      busy={busy}
      error={error}
      onClose={onClose}
      onConfirm={() => {
        setBusy(true);
        onRemove()
          .then(onClose)
          .catch((err) => {
            setBusy(false);
            setError(errorText(errorToHandler(err.error)));
          });
      }}
    >
      <p>{text}</p>
    </ConfirmDialog>
  );
};

const BucketSettings = () => {
  const { bucketName: bucket = "" } = useParams();
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<string>("general");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [version, setVersion] = useState<number>(0);
  const [error, setError] = useState<string>("");

  const load = useCallback(() => {
    setError("");
    api.buckets
      .getBucketSettings(bucket)
      .then((res) => setSettings(res.data))
      .catch((err) => setError(errorText(errorToHandler(err.error))));
  }, [bucket]);

  useEffect(load, [load]);

  const save: Save = (request, message) =>
    request().then((res) => {
      setSettings(res.data);
      setVersion((v) => v + 1); // the forms start again from the saved values
      dispatch(setSnackBarMessage(message));
    });

  // Only the form that was saved starts again, so text typed in the others stays
  const props = settings && { settings, save, bucket };
  const key = (...values: unknown[]) => JSON.stringify(values);

  return (
    <Fragment>
      <PageHeaderWrapper label={`Settings of ${bucket}`} />
      <div className="flex flex-1 flex-col gap-5 bg-background p-page">
        <Link
          to={IAM_PAGES.BUCKETS}
          className="inline-flex w-fit items-center gap-2 py-1 text-primary"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          All buckets
        </Link>
        {error !== "" && (
          <Alert
            variant="danger"
            title="Settings could not be loaded"
            action={
              <Button variant="outline" icon={RefreshCw} onClick={load}>
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {!settings && error === "" && <ListSkeleton label="Loading settings" />}
        {settings && props && (
          <Tabs
            label="Bucket settings"
            value={tab}
            onChange={setTab}
            tabs={[
              {
                id: "general",
                label: "General",
                content: (
                  <Cards>
                    <Versioning
                      key={key("versioning", settings.versioning)}
                      {...props}
                    />
                    <Quota key={key("quota", settings.quota)} {...props} />
                    <Cleanup
                      key={key(
                        "cleanup",
                        settings.cleanupDays,
                        settings.cleanupOldVersionsDays,
                      )}
                      {...props}
                    />
                  </Cards>
                ),
              },
              {
                id: "protection",
                label: "Protection",
                content: (
                  <Cards>
                    <Retention
                      key={key(
                        "retention",
                        settings.retentionMode,
                        settings.retentionDays,
                      )}
                      {...props}
                    />
                    <Encryption
                      key={key(
                        "encryption",
                        settings.encryption,
                        settings.encryptionKey,
                      )}
                      {...props}
                    />
                  </Cards>
                ),
              },
              {
                id: "notifications",
                label: "Notifications",
                content: (
                  <Cards>
                    <Notifications key={version} {...props} />
                  </Cards>
                ),
              },
              {
                id: "copies",
                label: "Copies",
                content: (
                  <Cards>
                    <Replication key={version} {...props} />
                  </Cards>
                ),
              },
            ]}
          />
        )}
      </div>
    </Fragment>
  );
};

const Cards = ({ children }: { children: React.ReactNode }) => (
  <div className="flex max-w-3xl flex-col gap-4 py-5">{children}</div>
);

export default BucketSettings;
