import axios from "axios";
import { config } from "../config.js";
import { logError } from "../utils/logger.js";

export type SmartleadEmailAccount = {
  id: number;
  from_email: string;
  warmup_details?: {
    status?: string;
  };
};

export function hasWarmupIssue(account: SmartleadEmailAccount): boolean {
  return (account.warmup_details?.status ?? "").toUpperCase() !== "ACTIVE";
}

function parseAccounts(payload: unknown): SmartleadEmailAccount[] {
  if (Array.isArray(payload)) {
    return payload as SmartleadEmailAccount[];
  }

  if (payload && typeof payload === "object") {
    const maybe = payload as Record<string, unknown>;
    if (Array.isArray(maybe.data)) {
      return maybe.data as SmartleadEmailAccount[];
    }
    if (Array.isArray(maybe.items)) {
      return maybe.items as SmartleadEmailAccount[];
    }
    if (Array.isArray(maybe.results)) {
      return maybe.results as SmartleadEmailAccount[];
    }
  }

  return [];
}

export async function fetchSmartleadEmailAccounts(): Promise<SmartleadEmailAccount[]> {
  if (!config.smartlead.apiKey) {
    throw new Error("SMARTLEAD_API_KEY is missing");
  }

  const url = `${config.smartlead.baseUrl}/api/v1/email-accounts/`;
  const limit = 100;
  let offset = 0;
  const all: SmartleadEmailAccount[] = [];
  const seen = new Set<number>();

  while (true) {
    let response;
    try {
      response = await axios.get(url, {
        params: { api_key: config.smartlead.apiKey, offset, limit },
        timeout: 20_000
      });
    } catch (error) {
      logError("smartlead.fetchEmailAccounts.failed", error, { offset, limit, url });
      throw error;
    }

    const page = parseAccounts(response.data);
    if (page.length === 0) {
      break;
    }

    for (const account of page) {
      if (typeof account.id !== "number" || seen.has(account.id)) {
        continue;
      }
      seen.add(account.id);
      all.push(account);
    }

    if (page.length < limit) {
      break;
    }
    offset += limit;
  }

  return all;
}
