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

import React, { useState } from "react";
import { errorText, errorToHandler } from "../../../api/errors";
import { Alert } from "../../../components/ui/alert";
import { Button } from "../../../components/ui/button";
import { ConfirmDialog } from "../../../components/ui/dialog";

interface SettingsCardProps {
  id: string;
  title: string;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  saveLabel?: string;
  disabled?: boolean; // nothing changed, or a field is missing
  confirm?: { title: string; label: string; text: React.ReactNode };
  onSave?: () => Promise<unknown>; // without it the card only shows information
  children?: React.ReactNode;
}

// One group of settings that is saved on its own
const SettingsCard = ({
  id,
  title,
  description,
  badge,
  saveLabel = "Save",
  disabled,
  confirm,
  onSave,
  children,
}: SettingsCardProps) => {
  const [saving, setSaving] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const save = () => {
    setSaving(true);
    setError("");
    onSave?.()
      .catch((err) => setError(errorText(errorToHandler(err.error))))
      .finally(() => {
        setSaving(false);
        setConfirming(false);
      });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-lg border bg-surface shadow-sm"
    >
      <form
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          if (!onSave || disabled || saving) {
            return;
          }
          if (confirm) {
            setConfirming(true);
          } else {
            save();
          }
        }}
        className="flex flex-col gap-4 p-card"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`${id}-title`} className="text-base font-semibold">
              {title}
            </h2>
            {badge}
          </div>
          {description && (
            <p className="mt-1 max-w-prose text-foreground-muted">
              {description}
            </p>
          )}
        </div>
        {children}
        {error !== "" && (
          <Alert variant="danger" title="Not saved">
            {error}
          </Alert>
        )}
        {onSave && (
          <div>
            <Button
              id={`${id}-save`}
              type="submit"
              loading={saving}
              disabled={disabled}
            >
              {saveLabel}
            </Button>
          </div>
        )}
      </form>
      {confirming && confirm && (
        <ConfirmDialog
          title={confirm.title}
          confirmLabel={confirm.label}
          busy={saving}
          onConfirm={save}
          onClose={() => setConfirming(false)}
        >
          {confirm.text}
        </ConfirmDialog>
      )}
    </section>
  );
};

export default SettingsCard;
