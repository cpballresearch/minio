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

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { Button } from "./button";

interface ToastProps {
  message: string;
  variant?: "default" | "danger";
  seconds: number;
  onClose: () => void;
}

// Mounted only while there is a message
export const Toast = ({
  message,
  variant = "default",
  seconds,
  onClose,
}: ToastProps) => {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const timer = setTimeout(() => close.current(), seconds * 1000);
    return () => clearTimeout(timer);
  }, [message, seconds]);

  const danger = variant === "danger";
  const Icon = danger ? CircleAlert : CircleCheck;

  // Outside the app root, so an open dialog does not hide it from screen readers
  return createPortal(
    <div
      data-toast
      role={danger ? "alert" : "status"}
      className="pointer-events-auto fixed inset-x-4 bottom-4 z-[1500] mx-auto flex w-fit max-w-lg items-center gap-3 rounded-md border bg-surface py-1 pl-4 pr-1 shadow-lg motion-safe:animate-dialog-in"
    >
      <Icon
        aria-hidden
        className={danger ? "h-5 w-5 text-danger" : "h-5 w-5 text-success"}
      />
      <span className="min-w-0 break-words py-2">{message}</span>
      <Button
        variant="ghost"
        size="icon"
        icon={X}
        aria-label="Close message"
        onClick={onClose}
      />
    </div>,
    document.body,
  );
};
