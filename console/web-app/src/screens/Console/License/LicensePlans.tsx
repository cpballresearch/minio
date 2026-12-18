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
import { Check, Minus } from "lucide-react";
import { buttonVariants } from "../../../components/ui/button";
import { cn } from "../../../components/ui/cn";
import { FEATURE_ITEMS, LICENSE_PLANS_INFORMATION } from "./utils";

const LicensePlans = () => (
  <div className="grid max-w-5xl gap-6 md:grid-cols-2">
    {LICENSE_PLANS_INFORMATION.map(({ planId, planName, commercial }) => (
      <div
        key={planId}
        role="region"
        aria-labelledby={`plan-${planId}`}
        className={cn(
          "flex flex-col rounded-lg border bg-surface shadow-sm",
          !commercial && "border-primary",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b p-card">
          <h2 id={`plan-${planId}`} className="text-lg font-semibold">
            {planName}
          </h2>
          {!commercial && (
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
              Your edition
            </span>
          )}
        </div>
        <dl className="flex flex-1 flex-col gap-4 p-card">
          {FEATURE_ITEMS.map(({ featureLabel, featurePlans }) => {
            const feature = featurePlans[planId];
            const available = feature !== "N/A";
            const Icon = available ? Check : Minus;
            return (
              <div key={featureLabel} className="flex gap-3">
                <Icon
                  aria-hidden
                  className={cn(
                    "mt-0.5 h-4 w-4",
                    available ? "text-success" : "text-foreground-muted",
                  )}
                />
                <div>
                  <dt className="font-medium">{featureLabel}</dt>
                  <dd className="text-foreground-muted">{feature}</dd>
                </div>
              </div>
            );
          })}
        </dl>
        <div className="p-card pt-0">
          <a
            href="https://min.io/signup?ref=con"
            target="_blank"
            rel="noopener"
            className={cn(
              buttonVariants({ variant: commercial ? "primary" : "outline" }),
              "w-full",
            )}
          >
            {commercial ? "Upgrade" : "Join Slack"}
          </a>
        </div>
      </div>
    ))}
  </div>
);

export default LicensePlans;
