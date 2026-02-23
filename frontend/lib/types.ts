export type RiskBucket = "urgent" | "medium" | "safe" | null;

export type DomainRow = {
  domain: string;
  provider: string;
  found: boolean;
  isPremium: boolean | null;
  sourceEmailCount: number;
  sourceEmails: string[];
  expiryAt: string | null;
  daysToExpiry: number | null;
  riskBucket: RiskBucket;
  warmupOffInboxes: number;
  notes: string[];
};

export type PriceRow = {
  domain: string;
  provider: string;
  price: number | null;
  currency: string | null;
  message: string;
};
