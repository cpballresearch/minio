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
import { useSearchParams } from "react-router-dom";
import { Pencil, RefreshCw, Trash2 } from "lucide-react";
import { api } from "api";
import { errorText, errorToHandler } from "api/errors";
import {
  LdapAccess,
  LdapAccessList,
  ServerSetting,
  ServerSettings as Settings,
} from "../../../api/consoleApi";
import { niceBytesInt, niceTimeFromSeconds } from "../../../common/utils";
import { useAppDispatch } from "../../../store";
import { setSnackBarMessage } from "../../../systemSlice";
import { Alert } from "../../../components/ui/alert";
import { Badge } from "../../../components/ui/badge";
import { Button, IconButton } from "../../../components/ui/button";
import {
  ConfirmDialog,
  Dialog,
  DialogBody,
  DialogFooter,
} from "../../../components/ui/dialog";
import {
  ChoiceCards,
  Input,
  RadioGroup,
  Select,
} from "../../../components/ui/field";
import { Progress } from "../../../components/ui/progress";
import { ListSkeleton } from "../../../components/ui/states";
import { Tabs } from "../../../components/ui/tabs";
import PageHeaderWrapper from "../Common/PageHeaderWrapper/PageHeaderWrapper";
import SettingsCard from "../Common/SettingsCard";
import {
  AUDIT,
  Connection,
  LDAP,
  NOTIFY,
  OPENID,
  valuesToSave,
} from "./connections";

// The server does not say that it waits for a restart, so this browser tab remembers it
const RESTART_KEY = "server-restart-needed";

const isSaved = (setting?: ServerSetting) =>
  !!setting &&
  (!!setting.target ||
    Object.entries(setting.values || {}).some(
      ([key, value]) =>
        value !== "" &&
        [
          "endpoint",
          "brokers",
          "broker",
          "address",
          "nsqd_address",
          "table",
          "index",
          "server_addr",
          "config_url",
        ].includes(key),
    ) ||
    (setting.savedSecrets || []).length > 0);

interface ConnectionFormProps {
  connections: Connection[]; // more than one shows a choice
  saved?: ServerSetting;
  askName?: boolean;
  title: string;
  onSaved: (restart: boolean) => void;
  onClose: () => void;
}

const ConnectionForm = ({
  connections,
  saved,
  askName,
  title,
  onSaved,
  onClose,
}: ConnectionFormProps) => {
  const [subsystem, setSubsystem] = useState<string>(connections[0].subsystem);
  const [name, setName] = useState<string>(saved?.target || "");
  const [form, setForm] = useState<Record<string, string>>(saved?.values || {});
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const { fields } =
    connections.find((c) => c.subsystem === subsystem) || connections[0];
  // The server leaves a saved password out, and sends "" when there is none
  const hasSecret = (key: string) =>
    !!saved &&
    (saved.savedSecrets?.includes(key) ||
      (!(key in (saved.values || {})) &&
        fields.some((f) => f.key === key && f.secret)));
  const nameValid = /^[A-Za-z0-9_-]{1,64}$/.test(name);
  const complete =
    (!askName || nameValid) &&
    fields.every(
      (f) => !f.required || f.options || form[f.key] || hasSecret(f.key),
    );

  const save = () => {
    setSaving(true);
    setError("");
    api.server
      .setServerSetting(subsystem, {
        target: name,
        values: valuesToSave(fields, form),
      })
      .then((res) => onSaved(!!res.data.restart))
      .catch((err) => {
        setSaving(false);
        setError(errorText(errorToHandler(err.error)));
      });
  };

  return (
    <Dialog title={title} onClose={onClose} className="max-w-2xl">
      <form
        noValidate
        autoComplete="off"
        className="flex min-h-0 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (complete && !saving) {
            save();
          }
        }}
      >
        <DialogBody>
          {connections.length > 1 && (
            <ChoiceCards
              name="connection-type"
              label="Type"
              options={connections.map((c) => ({
                value: c.subsystem,
                label: c.label,
              }))}
              value={subsystem}
              onChange={(value) => {
                setSubsystem(value);
                setForm({});
              }}
            />
          )}
          {askName && (
            <Input
              id="connection-name"
              label="Name"
              value={name}
              disabled={!!saved}
              hint="Letters, numbers, hyphens and underscores. Such as my-app"
              error={
                name !== "" && !nameValid
                  ? "Use only letters, numbers, hyphens and underscores"
                  : ""
              }
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const value = form[field.key] ?? field.options?.[0].value ?? "";
              const set = (next: string) =>
                setForm({ ...form, [field.key]: next });
              if (field.options) {
                return (
                  <div key={field.key} className="flex flex-col gap-1.5">
                    <RadioGroup
                      name={`connection-${field.key}`}
                      label={field.label}
                      options={field.options}
                      value={value}
                      onChange={set}
                    />
                    {field.hint && (
                      <p className="text-xs text-foreground-muted">
                        {field.hint}
                      </p>
                    )}
                  </div>
                );
              }
              return (
                <Input
                  key={field.key}
                  id={`connection-${field.key}`}
                  type={field.secret ? "password" : "text"}
                  autoComplete={field.secret ? "new-password" : "off"}
                  label={field.label}
                  hint={
                    hasSecret(field.key)
                      ? "Saved. Leave it empty to keep it."
                      : field.hint
                  }
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              );
            })}
          </div>
          {error !== "" && (
            <Alert variant="danger" title="Not saved">
              {error}
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          <Button id="connection-cancel" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            id="connection-save"
            type="submit"
            loading={saving}
            disabled={!complete}
          >
            Save
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

interface ConnectionsProps {
  title: string;
  description: string;
  addLabel: string;
  empty: string;
  connections: Connection[];
  single?: boolean; // only one can exist
  settings: Settings;
  onChanged: (message: string, restart: boolean) => void;
}

const address = (setting: ServerSetting) => {
  const v = setting.values || {};
  return (
    v.endpoint ||
    v.brokers ||
    v.broker ||
    v.address ||
    v.nsqd_address ||
    v.server_addr ||
    v.config_url ||
    v.table ||
    v.index ||
    ""
  );
};

// List of saved connections with add, change and remove
const Connections = ({
  title,
  description,
  addLabel,
  empty,
  connections,
  single,
  settings,
  onChanged,
}: ConnectionsProps) => {
  const [editing, setEditing] = useState<ServerSetting | "new" | null>(null);
  const [removing, setRemoving] = useState<ServerSetting | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const typeOf = (s: ServerSetting) =>
    connections.find((c) => c.subsystem === s.subsystem);
  const list = (settings.settings || []).filter((s) => typeOf(s) && isSaved(s));
  const nameOf = (s: ServerSetting) =>
    single ? typeOf(s)?.label || "" : s.target || "Default";

  const remove = () => {
    setBusy(true);
    setError("");
    api.server
      .deleteServerSetting(removing?.subsystem || "", {
        target: removing?.target || "",
      })
      .then((res) => {
        setRemoving(null);
        onChanged("Connection removed", !!res.data.restart);
      })
      .catch((err) => setError(errorText(errorToHandler(err.error))))
      .finally(() => setBusy(false));
  };

  return (
    <section className="rounded-lg border bg-surface shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 p-card">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-1 max-w-prose text-foreground-muted">
            {description}
          </p>
        </div>
        {(!single || list.length === 0) && (
          <Button variant="outline" onClick={() => setEditing("new")}>
            {addLabel}
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="px-card pb-5 text-foreground-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-border border-t">
          {list.map((s) => (
            <li
              key={`${s.subsystem}:${s.target}`}
              className="flex items-center gap-2 px-card py-3"
            >
              <div className="min-w-0 flex-1 break-words">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {nameOf(s)}
                  {!single && <Badge>{typeOf(s)?.label}</Badge>}
                  <Badge variant={s.enabled ? "success" : "neutral"}>
                    {s.enabled ? "On" : "Off"}
                  </Badge>
                </p>
                <p className="text-xs text-foreground-muted">{address(s)}</p>
              </div>
              {s.fromEnvironment ? (
                <span className="text-xs text-foreground-muted">
                  Set when the server starts
                </span>
              ) : (
                <>
                  <IconButton
                    icon={Pencil}
                    tooltip="Change"
                    label={`Change ${nameOf(s)}`}
                    onClick={() => setEditing(s)}
                  />
                  <IconButton
                    icon={Trash2}
                    tooltip="Remove"
                    label={`Remove ${nameOf(s)}`}
                    variant="dangerGhost"
                    onClick={() => {
                      setError("");
                      setRemoving(s);
                    }}
                  />
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <ConnectionForm
          title={editing === "new" ? addLabel : `Change ${nameOf(editing)}`}
          connections={
            editing === "new"
              ? connections
              : connections.filter((c) => c.subsystem === editing.subsystem)
          }
          saved={editing === "new" ? undefined : editing}
          askName={!single && (editing === "new" || editing.target !== "")}
          onClose={() => setEditing(null)}
          onSaved={(restart) => {
            setEditing(null);
            onChanged("Connection saved", restart);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove ${nameOf(removing)}?`}
          confirmLabel="Remove"
          busy={busy}
          error={error}
          onClose={() => setRemoving(null)}
          onConfirm={remove}
        >
          <p>
            {single
              ? "People can no longer sign in this way."
              : "The server stops sending messages to it."}
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
};

const LdapAccessCard = () => {
  const [list, setList] = useState<LdapAccessList | null>(null);
  const [error, setError] = useState<string>("");
  const [kind, setKind] = useState<"user" | "group">("user");
  const [name, setName] = useState<string>("");
  const [policy, setPolicy] = useState<string>("readwrite");

  useEffect(() => {
    api.server
      .listLdapAccess()
      .then((res) => setList(res.data))
      .catch((err) => setError(errorText(errorToHandler(err.error))));
  }, []);

  const remove = (item: LdapAccess, old: string) =>
    api.server
      .setLdapAccess({
        name: item.name || "",
        group: item.group,
        policy: old,
        remove: true,
      })
      .then((res) => {
        setError("");
        setList(res.data);
      })
      .catch((err) => setError(errorText(errorToHandler(err.error))));

  return (
    <SettingsCard
      id="ldap-access"
      title="Access of LDAP users"
      description="An LDAP user can sign in only after you give access to the user or to one of the groups."
      saveLabel="Give access"
      disabled={!list || name.trim() === ""}
      onSave={() =>
        api.server
          .setLdapAccess({ name, group: kind === "group", policy })
          .then((res) => {
            setList(res.data);
            setName("");
          })
      }
    >
      {error !== "" && (
        <Alert variant="danger" title="Something went wrong">
          {error}
        </Alert>
      )}
      {(list?.access || []).length > 0 && (
        <ul className="divide-y divide-border rounded-md border">
          {list?.access?.map((item) => (
            <li key={`${item.group}-${item.name}`} className="p-3">
              <p className="break-all font-medium">
                {item.name} {item.group && <Badge>Group</Badge>}
              </p>
              {item.policies?.map((p) => (
                <span key={p} className="mr-3 inline-flex items-center">
                  {p}
                  <IconButton
                    icon={Trash2}
                    tooltip="Remove"
                    label={`Remove ${p} from ${item.name}`}
                    variant="dangerGhost"
                    onClick={() => remove(item, p)}
                  />
                </span>
              ))}
            </li>
          ))}
        </ul>
      )}
      <RadioGroup
        name="ldap-kind"
        label="Give access to"
        value={kind}
        options={[
          { value: "user", label: "User" },
          { value: "group", label: "Group" },
        ]}
        onChange={setKind}
      />
      <Input
        id="ldap-name"
        label="Name in LDAP"
        hint={
          kind === "user"
            ? "Such as uid=anna,ou=people,dc=example,dc=com"
            : "Such as cn=staff,ou=groups,dc=example,dc=com"
        }
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Select
        id="ldap-policy"
        label="Access"
        options={(list?.policies || ["readwrite"]).map((p) => ({
          value: p,
          label: p,
        }))}
        value={policy}
        onChange={(e) => setPolicy(e.target.value)}
      />
    </SettingsCard>
  );
};

const Code = ({ children }: { children: string }) => (
  <pre className="m-0 overflow-x-auto rounded-md bg-surface-muted p-3 text-xs">
    <code>{children}</code>
  </pre>
);

const Facts = ({ items }: { items: [string, string][] }) => (
  <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
    {items.map(([name, value]) => (
      <div key={name} className="min-w-0">
        <dt className="text-xs text-foreground-muted">{name}</dt>
        <dd className="m-0 break-words text-lg font-semibold tabular-nums">
          {value}
        </dd>
      </div>
    ))}
  </dl>
);

const onOff = (on?: boolean) => (
  <Badge variant={on ? "success" : "neutral"}>{on ? "On" : "Off"}</Badge>
);

const Monitoring = ({ settings: s }: { settings: Settings }) => (
  <>
    <SettingsCard
      id="state"
      title="Server now"
      description="The server counts files from time to time, so new files can be missing for a while."
    >
      <Facts
        items={[
          ["Buckets", (s.buckets || 0).toLocaleString()],
          ["Files", (s.objects || 0).toLocaleString()],
          ["Size of files", niceBytesInt(s.usage || 0)],
          ["Drives working", `${s.drivesOnline || 0} of ${s.drivesTotal || 0}`],
          ["Running for", niceTimeFromSeconds(s.uptime || 0) || "just started"],
          ["Version", s.version || "unknown"],
        ]}
      />
      {!!s.diskTotal && (
        <div className="flex flex-col gap-1.5">
          <p>
            Disk: {niceBytesInt(s.diskUsed || 0)} of {niceBytesInt(s.diskTotal)}{" "}
            used
          </p>
          <Progress
            label="Disk used"
            value={((s.diskUsed || 0) / s.diskTotal) * 100}
            className="h-2"
          />
        </div>
      )}
    </SettingsCard>
    <SettingsCard
      id="prometheus"
      title="Metrics for Prometheus"
      badge={
        <Badge variant={s.metricsPublic ? "warning" : "neutral"}>
          {s.metricsPublic ? "Open without a token" : "Token needed"}
        </Badge>
      }
      description="Prometheus or Grafana can read metrics from the S3 address of this server. The last command makes the Prometheus settings with a token."
    >
      <Code>{`/minio/v2/metrics/cluster
/minio/v2/metrics/node
/minio/v2/metrics/bucket

mc admin prometheus generate ALIAS`}</Code>
    </SettingsCard>
  </>
);

const EncryptionInfo = ({ settings: s }: { settings: Settings }) => (
  <SettingsCard
    id="key-system"
    title="Key system"
    badge={onOff(s.encryptionReady)}
    description={
      s.encryptionReady
        ? "The server can encrypt files. Turn encryption on for a bucket in its settings, on the Protection tab."
        : "Encryption needs a key system. It can only be set when the server starts, so add it to the environment of the server and start it again."
    }
  >
    {s.encryptionReady ? (
      <p>
        Default key: <strong>{s.encryptionKey || "unknown"}</strong>
      </p>
    ) : (
      <>
        <p className="font-medium">External key system (KES)</p>
        <Code>{`MINIO_KMS_KES_ENDPOINT=https://kes.example.com:7373
MINIO_KMS_KES_KEY_NAME=my-key
MINIO_KMS_KES_API_KEY=kes:v1:...
MINIO_KMS_KES_CAPATH=/certs/kes-ca.crt`}</Code>
        <p className="font-medium">Or one fixed key, for a small server</p>
        <Code>{`# Make the key with: openssl rand -base64 32
MINIO_KMS_SECRET_KEY=my-key:BASE64_KEY`}</Code>
        <Alert variant="warning">
          Keep a copy of the key in a safe place. Without it, nobody can read
          the encrypted files.
        </Alert>
      </>
    )}
  </SettingsCard>
);

const FileTransfer = ({ settings: s }: { settings: Settings }) => (
  <>
    <SettingsCard
      id="sftp"
      title="SFTP"
      badge={onOff(!!s.sftpAddress)}
      description={
        s.sftpAddress
          ? `SFTP runs on ${s.sftpAddress}. People sign in with their username and password from this console.`
          : "SFTP can only be turned on when the server starts. Add this to the start command, and open the port."
      }
    >
      {!s.sftpAddress && (
        <Code>{`--sftp="address=:8022" --sftp="ssh-private-key=/keys/id_ed25519"`}</Code>
      )}
    </SettingsCard>
    <SettingsCard
      id="ftp"
      title="FTP"
      badge={onOff(!!s.ftpAddress)}
      description={
        s.ftpAddress
          ? `FTP runs on ${s.ftpAddress}. People sign in with their username and password from this console.`
          : "FTP can only be turned on when the server starts. Add this to the start command, and open the ports."
      }
    >
      {!s.ftpAddress && (
        <Code>{`--ftp="address=:8021" --ftp="passive-port-range=30000-30100" --ftp="tls-private-key=/certs/private.key" --ftp="tls-public-cert=/certs/public.crt"`}</Code>
      )}
      <p className="text-foreground-muted">
        Without the two tls values, FTP sends passwords as plain text. SFTP is
        the safer choice.
      </p>
    </SettingsCard>
  </>
);

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const ServerSettings = () => {
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "monitoring";
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string>("");
  const [restart, setRestart] = useState<boolean>(
    sessionStorage.getItem(RESTART_KEY) === "yes",
  );
  const [confirming, setConfirming] = useState<boolean>(false);
  const [restarting, setRestarting] = useState<boolean>(false);
  const [restartError, setRestartError] = useState<string>("");

  const load = useCallback(() => {
    setError("");
    api.server
      .getServerSettings()
      .then((res) => setSettings(res.data))
      .catch((err) => setError(errorText(errorToHandler(err.error))));
  }, []);

  useEffect(load, [load]);

  const onChanged = (message: string, needsRestart: boolean) => {
    dispatch(setSnackBarMessage(message));
    if (needsRestart) {
      sessionStorage.setItem(RESTART_KEY, "yes");
      setRestart(true);
    }
    load();
  };

  const restartServer = async () => {
    setRestarting(true);
    setRestartError("");
    try {
      await api.server.restartServer({ format: "json" });
    } catch (err: any) {
      // The connection can break because the server is already stopping
      if (err?.error?.message) {
        setRestarting(false);
        setRestartError(errorText(errorToHandler(err.error)));
        return;
      }
    }
    for (let tries = 0; tries < 30; tries++) {
      await wait(2000);
      const up = await api.login.loginDetail().then(
        () => true,
        () => false,
      );
      if (up) {
        sessionStorage.removeItem(RESTART_KEY);
        window.location.reload();
        return;
      }
    }
    setRestarting(false);
    setRestartError(
      "The server did not come back within one minute. Check the server log.",
    );
  };

  const shared = settings && { settings, onChanged };

  return (
    <Fragment>
      <PageHeaderWrapper label="Server settings" />
      <div className="flex flex-1 flex-col gap-5 bg-background p-page">
        {restart && (
          <Alert
            variant="warning"
            title="Restart needed"
            action={
              <Button
                id="restart-server"
                variant="outline"
                icon={RefreshCw}
                onClick={() => setConfirming(true)}
              >
                Restart server
              </Button>
            }
          >
            Your changes are saved. They show here and start to work after a
            restart.
          </Alert>
        )}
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
        {settings && shared && (
          <Tabs
            label="Server settings"
            value={tab}
            onChange={(next) => setParams({ tab: next }, { replace: true })}
            tabs={[
              {
                id: "monitoring",
                label: "Monitoring",
                content: (
                  <Cards>
                    <Monitoring settings={settings} />
                  </Cards>
                ),
              },
              {
                id: "notifications",
                label: "Notifications",
                content: (
                  <Cards>
                    <Connections
                      title="Connected apps"
                      description="Apps that can be told about files. After you connect one, choose the buckets and events in the settings of a bucket."
                      addLabel="Connect an app"
                      empty="No app is connected."
                      connections={NOTIFY}
                      {...shared}
                    />
                  </Cards>
                ),
              },
              {
                id: "login",
                label: "Company login",
                content: (
                  <Cards>
                    <Connections
                      title="OpenID"
                      description="People sign in with a provider such as Google, Microsoft Entra ID or Keycloak."
                      addLabel="Set up OpenID"
                      empty="OpenID is not set up."
                      connections={[OPENID]}
                      single
                      {...shared}
                    />
                    <Connections
                      title="LDAP or Active Directory"
                      description="People sign in with their company username and password. While LDAP is on, you cannot add sub users on the Users page. Sub users that already exist can still sign in."
                      addLabel="Set up LDAP"
                      empty="LDAP is not set up."
                      connections={[LDAP]}
                      single
                      {...shared}
                    />
                    {settings.settings?.some(
                      (s) =>
                        s.subsystem === LDAP.subsystem &&
                        isSaved(s) &&
                        s.enabled,
                    ) &&
                      !restart && <LdapAccessCard />}
                  </Cards>
                ),
              },
              {
                id: "audit",
                label: "Audit logs",
                content: (
                  <Cards>
                    <Connections
                      title="Logs to another system"
                      description="The audit log says who did what and when. The server sends each entry to the system you choose. It does not keep the log itself."
                      addLabel="Send logs"
                      empty="No logs are sent."
                      connections={AUDIT}
                      {...shared}
                    />
                  </Cards>
                ),
              },
              {
                id: "encryption",
                label: "Encryption",
                content: (
                  <Cards>
                    <EncryptionInfo settings={settings} />
                  </Cards>
                ),
              },
              {
                id: "transfer",
                label: "FTP and SFTP",
                content: (
                  <Cards>
                    <FileTransfer settings={settings} />
                  </Cards>
                ),
              },
            ]}
          />
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          title="Restart the server?"
          confirmLabel="Restart server"
          confirmVariant="primary"
          busy={restarting}
          error={restartError}
          onClose={() => !restarting && setConfirming(false)}
          onConfirm={restartServer}
        >
          <p>
            The server is offline for a few seconds. Uploads and downloads that
            run now are stopped. You may have to sign in again.
          </p>
        </ConfirmDialog>
      )}
    </Fragment>
  );
};

const Cards = ({ children }: { children: React.ReactNode }) => (
  <div className="flex max-w-3xl flex-col gap-4 py-5">{children}</div>
);

export default ServerSettings;
