import axios, { AxiosError } from "axios";
import { config } from "../../config.js";
import { ProviderDomainDetails } from "../../types.js";
import { logError, logInfo } from "../../utils/logger.js";
import { DomainProvider } from "./types.js";

type PorkbunBaseResponse = {
  status?: string;
  message?: string;
};

type PorkbunDomain = {
  domain?: string;
  expireDate?: string;
  expirationDate?: string;
  status?: string;
  autoRenew?: string;
};

const CACHE_TTL_MS = 60_000;
let cachedAt = 0;
let cachedDomains = new Map<string, PorkbunDomain>();

async function post<T>(path: string, payload: Record<string, unknown> = {}): Promise<T | null> {
  if (!config.porkbun.apiKey || !config.porkbun.secretKey) {
    return null;
  }

  try {
    const response = await axios.post<T>(
      `${config.porkbun.baseUrl}${path}`,
      {
        apikey: config.porkbun.apiKey,
        secretapikey: config.porkbun.secretKey,
        ...payload
      },
      { timeout: 20_000 }
    );

    return response.data;
  } catch (error) {
    logError("porkbun.post.failed", error, { path });
    const axiosError = error as AxiosError;
    if (axiosError.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

async function listAllDomains(): Promise<Map<string, PorkbunDomain>> {
  const now = Date.now();
  if (now - cachedAt < CACHE_TTL_MS && cachedDomains.size > 0) {
    return cachedDomains;
  }

  const startedAt = Date.now();
  const map = new Map<string, PorkbunDomain>();
  let start = 0;
  let pages = 0;

  while (true) {
    const data = await post<PorkbunBaseResponse & { domains?: PorkbunDomain[] }>(
      "/api/json/v3/domain/listAll",
      { start: String(start), includeLabels: "no" }
    );

    if (!data || data.status === "ERROR" || !Array.isArray(data.domains)) {
      break;
    }

    const chunk = data.domains;
    if (chunk.length === 0) {
      break;
    }

    for (const row of chunk) {
      const name = row.domain?.toLowerCase().trim();
      if (!name) {
        continue;
      }
      map.set(name, row);
    }

    pages += 1;
    if (chunk.length < 1000) {
      break;
    }
    start += 1000;
  }

  cachedAt = now;
  cachedDomains = map;
  logInfo("porkbun.listAll.completed", {
    pages,
    domains: map.size,
    ms: Date.now() - startedAt
  });
  return cachedDomains;
}

export const porkbunProvider: DomainProvider = {
  name: "porkbun",

  async getDomainDetails(domain: string): Promise<ProviderDomainDetails | null> {
    const allDomains = await listAllDomains();
    const details = allDomains.get(domain.toLowerCase());

    if (!details) {
      return null;
    }

    return {
      domain,
      isPremium: null,
      expiryAt: details.expireDate ?? details.expirationDate ?? null,
      autoRenew:
        details.autoRenew === undefined
          ? null
          : String(details.autoRenew) === "1",
      status: details.status ?? null
    };
  }
};
