import { ProviderName } from "./config.js";

export type RiskBucket = "urgent" | "medium" | "safe";

export type DomainStatus = {
  domain: string;
  provider: ProviderName | "unknown";
  found: boolean;
  isPremium: boolean | null;
  sourceEmailCount: number;
  sourceEmails: string[];
  expiryAt: string | null;
  daysToExpiry: number | null;
  riskBucket: RiskBucket | null;
  warmupOffInboxes: number;
  notes: string[];
};

export type ProviderDomainDetails = {
  domain: string;
  isPremium: boolean | null;
  expiryAt: string | null;
  autoRenew: boolean | null;
  status: string | null;
};
