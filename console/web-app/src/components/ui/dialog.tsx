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
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "./button";
import { cn } from "./cn";
import { Alert } from "./alert";

interface DialogProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  hideClose?: boolean;
  className?: string;
  children: React.ReactNode;
}

// Mounted only while open. Radix traps focus and closes on Escape.
export const Dialog = ({
  title,
  description,
  onClose,
  hideClose,
  className,
  children,
}: DialogProps) => {
  // Radix returns focus only to its own trigger, which these dialogs do not use
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[1300] grid grid-cols-[minmax(0,1fr)] place-items-center bg-overlay p-4 motion-safe:animate-fade-in">
          <DialogPrimitive.Content
            // Closing a message must not close the dialog under it
            onPointerDownOutside={(e) => {
              if ((e.target as Element).closest("[data-toast]")) {
                e.preventDefault();
              }
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              opener?.focus();
            }}
            {...(!description && { "aria-describedby": undefined })}
            className={cn(
              "flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col rounded-lg border bg-surface shadow-lg motion-safe:animate-dialog-in",
              className,
            )}
          >
            <div className="flex items-start gap-4 px-card pb-2 pt-4">
              <div className="min-w-0 flex-1 pt-1.5">
                <DialogPrimitive.Title className="break-words text-lg font-semibold">
                  {title}
                </DialogPrimitive.Title>
                {description && (
                  <DialogPrimitive.Description className="mt-1 text-foreground-muted">
                    {description}
                  </DialogPrimitive.Description>
                )}
              </div>
              {!hideClose && (
                <DialogPrimitive.Close asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    icon={X}
                    aria-label="Close"
                  />
                </DialogPrimitive.Close>
              )}
            </div>
            {children}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export const DialogBody = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-card py-3">
    {children}
  </div>
);

export const DialogFooter = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-wrap justify-end gap-2 border-t px-card py-4">
    {children}
  </div>
);

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  confirmVariant?: "danger" | "primary";
  busy?: boolean;
  disabled?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const ConfirmDialog = ({
  title,
  confirmLabel,
  confirmVariant = "danger",
  busy,
  disabled,
  error,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) => (
  <Dialog title={title} onClose={onClose} className="max-w-md">
    <DialogBody>
      <div className="flex flex-col gap-4 break-words text-foreground-muted">
        {children}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
    </DialogBody>
    <DialogFooter>
      <Button
        id="confirm-cancel"
        variant="outline"
        disabled={busy}
        onClick={onClose}
      >
        Cancel
      </Button>
      <Button
        id="confirm-ok"
        variant={confirmVariant}
        loading={busy}
        disabled={disabled}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </DialogFooter>
  </Dialog>
);
