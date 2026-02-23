import { ProviderName } from "../config.js";
import { DomainStatus, RiskBucket } from "../types.js";
import { logError } from "../utils/logger.js";
import { fetchSmartleadEmailAccounts, hasWarmupIssue } from "./smartlead.js";
import { providersInOrder } from "./providers/index.js";

function extractDomain(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf("@");
  if (at === -1) {
    return null;
  }
  const domain = trimmed.slice(at + 1);
  return domain.includes(".") ? domain : null;
}

function toRiskBucket(daysToExpiry: number | null): RiskBucket | null {
  if (daysToExpiry === null) {
    return null;
  }
  if (daysToExpiry < 15) {
    return "urgent";
  }
  if (daysToExpiry <= 45) {
    return "medium";
  }
  return "safe";
}

function daysUntil(dateIso: string | null): number | null {
  if (!dateIso) {
    return null;
  }
  const now = Date.now();
  const expiryMs = new Date(dateIso).getTime();
  if (Number.isNaN(expiryMs)) {
    return null;
  }
  return Math.ceil((expiryMs - now) / (1000 * 60 * 60 * 24));
}

export async function buildDomainSnapshot(termYears = 1): Promise<{
  inboxesSeen: number;
  warmupOffInboxes: number;
  domains: DomainStatus[];
}> {
  void termYears;
  const accounts = await fetchSmartleadEmailAccounts();
  const warmupOff = accounts.filter((account) => hasWarmupIssue(account));

  const domainMap = new Map<string, { emails: string[]; inboxCount: number }>();

  for (const account of warmupOff) {
    const domain = extractDomain(account.from_email);
    if (!domain) {
      continue;
    }

    const current = domainMap.get(domain) ?? { emails: [], inboxCount: 0 };
    current.emails.push(account.from_email.toLowerCase());
    current.inboxCount += 1;
    domainMap.set(domain, current);
  }

  const domains: DomainStatus[] = [];
  const unavailableProviders = new Set<string>();

  for (const [domain, data] of domainMap.entries()) {
    let provider: ProviderName | "unknown" = "unknown";
    let found = false;
    let isPremium: boolean | null = null;
    let expiryAt: string | null = null;
    const notes: string[] = [];

    for (const adapter of providersInOrder) {
      if (unavailableProviders.has(adapter.name)) {
        notes.push(`Provider unavailable in this scan: ${adapter.name}`);
        continue;
      }

      let details = null;
      try {
        details = await adapter.getDomainDetails(domain);
      } catch (error) {
        logError("provider.getDomainDetails.failed", error, { provider: adapter.name, domain });
        unavailableProviders.add(adapter.name);
        notes.push(`Provider lookup failed: ${adapter.name}`);
        continue;
      }

      if (!details) {
        continue;
      }

      provider = adapter.name as ProviderName;
      found = true;
      isPremium = details.isPremium;
      expiryAt = details.expiryAt;
      if (details.status) {
        notes.push(`Status: ${details.status}`);
      }
      if (details.autoRenew !== null) {
        notes.push(`Auto renew: ${details.autoRenew ? "on" : "off"}`);
      }
      break;
    }

    const daysToExpiry = daysUntil(expiryAt);
    const riskBucket = toRiskBucket(daysToExpiry);
    if (!found) {
      notes.push("Domain not found in configured provider waterfall");
    }

    domains.push({
      domain,
      provider,
      found,
      isPremium,
      sourceEmailCount: data.emails.length,
      sourceEmails: Array.from(new Set(data.emails)),
      expiryAt,
      daysToExpiry,
      riskBucket,
      warmupOffInboxes: data.inboxCount,
      notes
    });
  }

  domains.sort((a, b) => {
    const av = a.daysToExpiry ?? Number.MAX_SAFE_INTEGER;
    const bv = b.daysToExpiry ?? Number.MAX_SAFE_INTEGER;
    return av - bv;
  });

  return {
    inboxesSeen: accounts.length,
    warmupOffInboxes: warmupOff.length,
    domains
  };
}
