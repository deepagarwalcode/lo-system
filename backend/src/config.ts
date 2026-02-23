import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongoUri: required("MONGO_URI"),
  jwtSecret: required("JWT_SECRET"),
  appUsername: required("APP_USERNAME"),
  appPassword: required("APP_PASSWORD"),

  smartlead: {
    apiKey: process.env.SMARTLEAD_API_KEY ?? "",
    baseUrl: process.env.SMARTLEAD_BASE_URL ?? "https://server.smartlead.ai"
  },

  godaddy: {
    apiKey: process.env.GODADDY_API_KEY ?? "",
    apiSecret: process.env.GODADDY_API_SECRET ?? "",
    baseUrl: process.env.GODADDY_BASE_URL ?? "https://api.godaddy.com"
  },

  porkbun: {
    apiKey: process.env.PORKBUN_API_KEY ?? "",
    secretKey: process.env.PORKBUN_SECRET_KEY ?? "",
    baseUrl: process.env.PORKBUN_BASE_URL ?? "https://api.porkbun.com"
  },

  spaceship: {
    apiKey: process.env.SPACESHIP_API_KEY ?? "",
    apiSecret: process.env.SPACESHIP_API_SECRET ?? "",
    baseUrl: process.env.SPACESHIP_BASE_URL ?? "https://api.spaceship.dev"
  }
};

export const providerOrder = ["spaceship"] as const;
export type ProviderName = (typeof providerOrder)[number];
