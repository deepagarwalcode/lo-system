import axios, { AxiosError } from "axios";
import { config } from "../../config.js";
import { ProviderDomainDetails } from "../../types.js";
import { DomainProvider } from "./types.js";

function authHeader(): string {
  return `sso-key ${config.godaddy.apiKey}:${config.godaddy.apiSecret}`;
}

async function safeGet<T>(path: string): Promise<T | null> {
  if (!config.godaddy.apiKey || !config.godaddy.apiSecret) {
    return null;
  }

  try {
    const response = await axios.get<T>(`${config.godaddy.baseUrl}${path}`, {
      headers: { Authorization: authHeader() },
      timeout: 20_000
    });
    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;
    if (axiosError.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

export const godaddyProvider: DomainProvider = {
  name: "godaddy",

  async getDomainDetails(domain: string): Promise<ProviderDomainDetails | null> {
    const data = await safeGet<Record<string, unknown>>(`/v1/domains/${domain}`);
    if (!data) {
      return null;
    }

    return {
      domain,
      isPremium: null,
      expiryAt: (data.expires as string | undefined) ?? null,
      autoRenew: (data.renewAuto as boolean | undefined) ?? null,
      status: (data.status as string | undefined) ?? null
    };
  }
};
