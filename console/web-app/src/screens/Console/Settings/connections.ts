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

export interface Field {
  key: string; // name on the server
  label: string;
  hint?: string;
  required?: boolean;
  secret?: boolean; // the server never sends it back
  fallback?: string; // sent when the field is empty
  options?: { value: string; label: string }[]; // the first one is the default
}

export interface Connection {
  subsystem: string;
  label: string;
  fields: Field[];
}

const ON_OFF = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
];

const FORMAT: Field = {
  key: "format",
  label: "What to store",
  required: true,
  options: [
    { value: "namespace", label: "One row per file" },
    { value: "access", label: "One row per event" },
  ],
};

const KAFKA: Field[] = [
  {
    key: "brokers",
    label: "Kafka servers",
    hint: "Such as kafka:9092. Put a comma between servers.",
    required: true,
  },
  { key: "topic", label: "Topic", required: true },
  { key: "sasl", label: "Sign in with a password", options: ON_OFF },
  { key: "sasl_username", label: "Username" },
  { key: "sasl_password", label: "Password", secret: true },
  { key: "tls", label: "Use TLS", options: ON_OFF },
];

const WEBHOOK: Field[] = [
  {
    key: "endpoint",
    label: "Web address",
    hint: "The server sends a POST request to this address.",
    required: true,
  },
  {
    key: "auth_token",
    label: "Token",
    hint: "Optional. Sent in the Authorization header.",
    secret: true,
  },
];

export const NOTIFY: Connection[] = [
  { subsystem: "notify_webhook", label: "Webhook", fields: WEBHOOK },
  { subsystem: "notify_kafka", label: "Kafka", fields: KAFKA },
  {
    subsystem: "notify_mysql",
    label: "MySQL",
    fields: [
      {
        key: "dsn_string",
        label: "Connection text",
        hint: "Such as user:password@tcp(host:3306)/database",
        required: true,
        secret: true,
      },
      { key: "table", label: "Table", required: true },
      FORMAT,
    ],
  },
  {
    subsystem: "notify_postgres",
    label: "PostgreSQL",
    fields: [
      {
        key: "connection_string",
        label: "Connection text",
        hint: "Such as host=db port=5432 user=me password=secret dbname=files sslmode=disable",
        required: true,
        secret: true,
      },
      { key: "table", label: "Table", required: true },
      FORMAT,
    ],
  },
  {
    subsystem: "notify_redis",
    label: "Redis",
    fields: [
      {
        key: "address",
        label: "Address",
        hint: "Such as redis:6379",
        required: true,
      },
      { key: "key", label: "Key", required: true },
      { key: "password", label: "Password", secret: true },
      FORMAT,
    ],
  },
  {
    subsystem: "notify_amqp",
    label: "RabbitMQ",
    fields: [
      {
        key: "url",
        label: "Address",
        hint: "Such as amqp://user:password@host:5672",
        required: true,
        secret: true,
      },
      { key: "exchange", label: "Exchange" },
      { key: "exchange_type", label: "Exchange type", hint: "Such as fanout" },
      { key: "routing_key", label: "Routing key" },
    ],
  },
  {
    subsystem: "notify_mqtt",
    label: "MQTT",
    fields: [
      {
        key: "broker",
        label: "Address",
        hint: "Such as tcp://mqtt:1883",
        required: true,
      },
      { key: "topic", label: "Topic", required: true },
      { key: "username", label: "Username" },
      { key: "password", label: "Password", secret: true },
    ],
  },
  {
    subsystem: "notify_nats",
    label: "NATS",
    fields: [
      {
        key: "address",
        label: "Address",
        hint: "Such as nats:4222",
        required: true,
      },
      { key: "subject", label: "Subject", required: true },
      { key: "username", label: "Username" },
      { key: "password", label: "Password", secret: true },
    ],
  },
  {
    subsystem: "notify_nsq",
    label: "NSQ",
    fields: [
      {
        key: "nsqd_address",
        label: "Address",
        hint: "Such as nsq:4150",
        required: true,
      },
      { key: "topic", label: "Topic", required: true },
    ],
  },
  {
    subsystem: "notify_elasticsearch",
    label: "Elasticsearch",
    fields: [
      {
        key: "url",
        label: "Web address",
        hint: "Such as http://elastic:9200",
        required: true,
        secret: true,
      },
      { key: "index", label: "Index", required: true },
      { key: "username", label: "Username" },
      { key: "password", label: "Password", secret: true },
      FORMAT,
    ],
  },
];

export const AUDIT: Connection[] = [
  {
    subsystem: "audit_webhook",
    label: "Audit log to a webhook",
    fields: WEBHOOK,
  },
  { subsystem: "audit_kafka", label: "Audit log to Kafka", fields: KAFKA },
  {
    subsystem: "logger_webhook",
    label: "Server errors to a webhook",
    fields: WEBHOOK,
  },
];

export const LDAP: Connection = {
  subsystem: "identity_ldap",
  label: "LDAP or Active Directory",
  fields: [
    {
      key: "server_addr",
      label: "Server address",
      hint: "Such as ldap.example.com:636",
      required: true,
    },
    {
      key: "lookup_bind_dn",
      label: "Account that searches users",
      hint: "Such as cn=reader,dc=example,dc=com",
      required: true,
    },
    {
      key: "lookup_bind_password",
      label: "Password of that account",
      required: true,
      secret: true,
    },
    {
      key: "user_dn_search_base_dn",
      label: "Where the users are",
      hint: "Such as ou=people,dc=example,dc=com",
      required: true,
    },
    {
      key: "user_dn_search_filter",
      label: "How to find a user",
      hint: "%s is the username. Such as (uid=%s)",
      required: true,
    },
    {
      key: "group_search_base_dn",
      label: "Where the groups are",
      hint: "Optional",
    },
    {
      key: "group_search_filter",
      label: "How to find the groups of a user",
      hint: "Optional. %d is the user. Such as (&(objectclass=groupOfNames)(member=%d))",
    },
    {
      key: "server_insecure",
      label: "Allow a connection without TLS",
      hint: "Passwords then travel as plain text. Only for tests.",
      options: ON_OFF,
    },
    { key: "server_starttls", label: "Use StartTLS", options: ON_OFF },
  ],
};

export const OPENID: Connection = {
  subsystem: "identity_openid",
  label: "OpenID",
  fields: [
    {
      key: "config_url",
      label: "Discovery address",
      hint: "Such as https://login.example.com/.well-known/openid-configuration",
      required: true,
    },
    { key: "client_id", label: "Client ID", required: true },
    {
      key: "client_secret",
      label: "Client secret",
      required: true,
      secret: true,
    },
    {
      key: "display_name",
      label: "Text on the sign-in button",
      hint: "Such as Google",
    },
    {
      key: "scopes",
      label: "Scopes",
      hint: "Such as openid,profile,email",
    },
    {
      key: "role_policy",
      label: "Access for everyone who signs in this way",
      hint: "A policy such as readwrite, readonly or consoleAdmin. Leave it empty if the provider sends the policy in the token.",
    },
    {
      key: "claim_name",
      label: "Token field with the policy",
      hint: "Only used when the access above is empty. The default is policy.",
      fallback: "policy",
    },
    {
      key: "redirect_uri",
      label: "Return address",
      hint: "The address of this console plus /oauth_callback. Add the same address at the provider.",
    },
  ],
};

// arn:minio:sqs::my-app:webhook becomes "my-app (Webhook)"
export const targetLabel = (arn: string) => {
  const [, , , , name, type] = arn.split(":");
  const connection = NOTIFY.find((c) => c.subsystem === `notify_${type}`);
  return name
    ? `${name === "_" ? "Default" : name} (${connection?.label || type})`
    : arn;
};

// The values to send: an empty password means "keep the saved one"
export const valuesToSave = (
  fields: Field[],
  form: Record<string, string>,
): Record<string, string> => {
  const values: Record<string, string> = { enable: "on" };
  for (const field of fields) {
    const value =
      (form[field.key] ?? field.options?.[0].value ?? "").trim() ||
      field.fallback ||
      "";
    if (value !== "" || !field.secret) {
      values[field.key] = value;
    }
  }
  return values;
};
