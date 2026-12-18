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

type PlanId = "openSource" | "eosPlus";

interface PlansFeatures {
  featureLabel: string;
  featurePlans: Record<PlanId, string>;
}

export const FEATURE_ITEMS: PlansFeatures[] = [
  {
    featureLabel: "License",
    featurePlans: {
      openSource: "GNU AGPL v3 License",
      eosPlus: "Enterprise License",
    },
  },
  {
    featureLabel: "Intended Use",
    featurePlans: {
      openSource: "Test and Dev Use",
      eosPlus:
        "Production Use (Site-Replication, Enterprise Grade Security, Encryption and Key Management)",
    },
  },
  {
    featureLabel: "Features",
    featurePlans: {
      openSource: "Basic Features",
      eosPlus:
        "Basic Features, S3 Express, Non-Disruptive Upgrade, QoS, Catalog, Monitoring, Audit Logs, Health-Diagnostics, RDMA, GPU Direct, AI Features",
    },
  },
  {
    featureLabel: "Support",
    featurePlans: {
      openSource: "Community Support",
      eosPlus:
        "SLA backed - 24/7/365, <4 hr response time, Instant SLA for P0 issues",
    },
  },
  {
    featureLabel: "Regulatory Compliance",
    featurePlans: {
      openSource: "N/A",
      eosPlus:
        "FIPS 140-a Compliant, Pentest, SOC2, ISO 27001, SEC 17a-4(f), FINRA 4511(c) and CFTC 1.31(c)-(d)",
    },
  },
  {
    featureLabel: "Optimizations",
    featurePlans: {
      openSource: "N/A",
      eosPlus:
        "Optimizations for Small Objects, Bulk Deletes, List Operations, Low TTFB, Distributed Cache",
    },
  },
];

export const LICENSE_PLANS_INFORMATION: {
  planId: PlanId;
  planName: string;
  commercial: boolean;
}[] = [
  { planId: "openSource", planName: "MinIO Community", commercial: false },
  { planId: "eosPlus", planName: "MinIO Enterprise", commercial: true },
];

const LICENSE_CONSENT_STORE_KEY = "agpl_minio_license_consent";
export const setLicenseConsent = () => {
  localStorage.setItem(LICENSE_CONSENT_STORE_KEY, "true");
};

export const getLicenseConsent = () => {
  return localStorage.getItem(LICENSE_CONSENT_STORE_KEY) === "true";
};
