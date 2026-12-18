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

import React from "react";
import { cva, VariantProps } from "class-variance-authority";
import { LoaderCircle, LucideIcon } from "lucide-react";
import { cn } from "./cn";
import { Tooltip } from "./tooltip";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-sm enabled:hover:bg-primary-hover",
        outline:
          "border border-border-control bg-surface text-foreground enabled:hover:bg-surface-muted",
        ghost:
          "text-foreground-muted enabled:hover:bg-surface-muted enabled:hover:text-foreground",
        danger:
          "bg-danger text-danger-foreground shadow-sm enabled:hover:bg-danger-hover",
        dangerGhost:
          "text-foreground-muted enabled:hover:bg-danger-soft enabled:hover:text-danger",
      },
      size: { default: "h-control px-4", icon: "h-control w-control" },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    icon?: LucideIcon;
    loading?: boolean;
    tooltip?: string;
  };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      icon,
      loading,
      tooltip,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref,
  ) => {
    const Icon = loading ? LoaderCircle : icon;
    const button = (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {Icon && (
          <Icon
            aria-hidden
            className={cn("h-4 w-4", loading && "motion-safe:animate-spin")}
          />
        )}
        {children}
      </button>
    );
    if (!tooltip) {
      return button;
    }
    // The wrapper lets a disabled button still explain why it is disabled
    return (
      <Tooltip content={tooltip}>
        <span className="grid rounded-md" tabIndex={disabled ? 0 : undefined}>
          {button}
        </span>
      </Tooltip>
    );
  },
);
Button.displayName = "Button";

interface IconButtonProps extends Omit<ButtonProps, "children" | "size"> {
  label: string; // read by screen readers and shown as the tooltip
  icon: LucideIcon;
}

export const IconButton = ({
  label,
  tooltip,
  variant = "ghost",
  ...props
}: IconButtonProps) => (
  <Button
    aria-label={label}
    tooltip={tooltip || label}
    variant={variant}
    size="icon"
    {...props}
  />
);
