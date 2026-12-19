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
import { Check, ChevronDown, Eye, EyeOff, Minus } from "lucide-react";
import { Button } from "./button";
import { cn } from "./cn";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: React.ReactNode;
  hint?: string;
  error?: string; // replaces the hint
}

export const Input = ({
  id,
  label,
  hint,
  error,
  type,
  ...props
}: InputProps) => {
  const note = error || hint;
  const [visible, setVisible] = useState<boolean>(false);
  const password = type === "password";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={password && visible ? "text" : type}
          aria-describedby={note ? `${id}-hint` : undefined}
          aria-invalid={!!error}
          className={cn(
            // 16px on phones stops iOS from zooming into the field
            "h-control w-full rounded-md border border-border-control bg-surface px-3 text-base text-foreground placeholder:text-foreground-muted disabled:opacity-50 md:text-sm",
            password && "pr-12",
            error && "border-danger",
          )}
          {...props}
        />
        {password && (
          <Button
            variant="ghost"
            size="icon"
            icon={visible ? EyeOff : Eye}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-0 top-0"
            onClick={() => setVisible(!visible)}
          />
        )}
      </div>
      {note && (
        <p
          id={`${id}-hint`}
          className={cn(
            "text-xs",
            error ? "text-danger" : "text-foreground-muted",
          )}
        >
          {note}
        </p>
      )}
    </div>
  );
};

interface SwitchProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch = ({ id, label, hint, checked, onChange }: SwitchProps) => (
  <label
    htmlFor={id}
    className="flex cursor-pointer items-center justify-between gap-4"
  >
    <span>
      <span className="block font-medium">{label}</span>
      {hint && (
        <span className="block text-xs text-foreground-muted">{hint}</span>
      )}
    </span>
    <input
      id={id}
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-border-control transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-surface before:transition-transform before:content-[''] checked:bg-primary checked:before:translate-x-5"
    />
  </label>
);

interface RadioGroupProps<T extends string> {
  name: string;
  label: React.ReactNode;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  inline?: boolean; // label and options on one row
}

// Native radios, so arrow keys work. Drawn as one segmented control.
export const RadioGroup = <T extends string>({
  name,
  label,
  options,
  value,
  onChange,
  inline,
}: RadioGroupProps<T>) => (
  <div
    role="radiogroup"
    aria-labelledby={`${name}-label`}
    className={cn(
      "flex gap-1.5",
      inline ? "flex-wrap items-center justify-between" : "flex-col",
    )}
  >
    <span
      id={`${name}-label`}
      className={cn(
        "min-w-0 break-words",
        inline ? "flex-1 basis-32" : "font-medium",
      )}
    >
      {label}
    </span>
    <div className="flex rounded-md bg-surface-muted p-1">
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex-1 cursor-pointer text-center"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="peer absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-sm"
          />
          <span className="pointer-events-none relative block whitespace-nowrap rounded-sm px-4 py-1.5 text-foreground-muted peer-checked:bg-surface peer-checked:font-semibold peer-checked:text-primary peer-checked:shadow-sm">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  </div>
);

interface ChoiceCardsProps {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

// For more choices than fit in a RadioGroup. The cards wrap.
export const ChoiceCards = ({
  name,
  label,
  options,
  value,
  onChange,
}: ChoiceCardsProps) => (
  <div
    role="radiogroup"
    aria-labelledby={`${name}-label`}
    className="flex flex-col gap-1.5"
  >
    <span id={`${name}-label`} className="font-medium">
      {label}
    </span>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label key={option.value} className="relative cursor-pointer">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="peer absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-md"
          />
          <span className="pointer-events-none relative block rounded-md border border-border-control px-4 py-2.5 peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:font-semibold peer-checked:text-primary">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  </div>
);

interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  hideLabel?: boolean; // only for screen readers, such as in table rows
  indeterminate?: boolean;
}

export const Checkbox = ({
  label,
  hideLabel,
  indeterminate = false,
  ...props
}: CheckboxProps) => (
  <label className="flex w-fit cursor-pointer items-center gap-2">
    <span className="relative inline-flex">
      <input
        type="checkbox"
        ref={(el) => {
          if (el) {
            el.indeterminate = indeterminate;
          }
        }}
        className="peer h-5 w-5 cursor-pointer appearance-none rounded-sm border border-border-control bg-surface checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
      <Check
        aria-hidden
        className="pointer-events-none absolute left-0.5 top-0.5 hidden h-4 w-4 text-primary-foreground peer-checked:block peer-indeterminate:hidden"
      />
      <Minus
        aria-hidden
        className="pointer-events-none absolute left-0.5 top-0.5 hidden h-4 w-4 text-primary-foreground peer-indeterminate:block"
      />
    </span>
    <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
  </label>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  options: { value: string; label: string }[];
}

export const Select = ({ id, label, options, ...props }: SelectProps) => (
  <span className="inline-flex items-center gap-2">
    <label htmlFor={id}>{label}</label>
    <span className="relative inline-flex">
      <select
        id={id}
        className="m-0 h-control cursor-pointer appearance-none rounded-md border border-border-control bg-surface pl-3 pr-9 font-[inherit] text-sm text-foreground"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted"
      />
    </span>
  </span>
);
