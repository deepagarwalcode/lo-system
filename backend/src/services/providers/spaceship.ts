import axios, { AxiosError } from "axios";
import { config } from "../../config.js";
import { ProviderDomainDetails } from "../../types.js";
import { DomainProvider } from "./types.js";
import { logError } from "../../utils/logger.js";

function headers(): Record<string, string> {
  return {
    "X-Api-Key": config.spaceship.apiKey,
    "X-Api-Secret": config.spaceship.apiSecret
  };
}

async function safeGet<T>(path: string): Promise<T | null> {
  if (!config.spaceship.apiKey || !config.spaceship.apiSecret) {
    return null;
  }

  try {
    const response = await axios.get<T>(`${config.spaceship.baseUrl}${path}`, {
      headers: headers(),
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

export type SpaceshipRenewPrice = {
  domain: string;
  price: number | null;
  currency: string | null;
  message: string;
};

export async function getSpaceshipRenewalPrice(domain: string, years = 1): Promise<SpaceshipRenewPrice> {
  const path = `/v1/domains/${domain}/renewal-price?years=${years}`;
  try {
    const data = await safeGet<Record<string, unknown>>(path);
    if (!data) {
      return {
        domain,
        price: null,
        currency: null,
        message: "Renewal price not available from Spaceship API"
      };
    }

    const priceRaw =
      (typeof data.price === "number" ? data.price : null) ??
      (typeof data.renewalPrice === "number" ? data.renewalPrice : null) ??
      (typeof data.amount === "number" ? data.amount : null);

    const currencyRaw =
      (typeof data.currency === "string" ? data.currency : null) ??
      (typeof data.currencyCode === "string" ? data.currencyCode : null);

    return {
      domain,
      price: priceRaw,
      currency: currencyRaw,
      message: priceRaw === null ? "Unable to parse renewal price from Spaceship response" : "ok"
    };
  } catch (error) {
    logError("spaceship.getRenewalPrice.failed", error, { domain, path });
    return {
      domain,
      price: null,
      currency: null,
      message: error instanceof Error ? error.message : "Spaceship renewal price fetch failed"
    };
  }
}

export const spaceshipProvider: DomainProvider = {
  name: "spaceship",

  async getDomainDetails(domain: string): Promise<ProviderDomainDetails | null> {
    const data = await safeGet<Record<string, unknown>>(`/v1/domains/${domain}`);
    if (!data) {
      return null;
    }

    const premiumRaw =
      (typeof data.isPremium === "boolean" ? data.isPremium : null) ??
      (typeof data.premium === "boolean" ? data.premium : null) ??
      (typeof data.premiumDomain === "boolean" ? data.premiumDomain : null);

    return {
      domain,
      isPremium: premiumRaw,
      expiryAt: (data.expirationDate as string | undefined) ?? (data.expiryDate as string | undefined) ?? null,
      autoRenew: (data.autoRenew as boolean | undefined) ?? null,
      status: (data.status as string | undefined) ?? null
    };
  }
};
