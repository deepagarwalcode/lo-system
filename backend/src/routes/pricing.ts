import { Router } from "express";
import { z } from "zod";
import { buildDomainSnapshot } from "../services/domainPipeline.js";
import { getSpaceshipRenewalPrice } from "../services/providers/spaceship.js";
import { logInfo } from "../utils/logger.js";

const schema = z.object({
  domains: z.array(z.string().min(3)).min(1),
  years: z.number().int().min(1).max(5).default(1)
});

export const pricingRouter = Router();

pricingRouter.post("/spaceship", async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const selected = parsed.data.domains.map((d) => d.trim().toLowerCase());
  const years = parsed.data.years;

  const snapshot = await buildDomainSnapshot(1);
  const byDomain = new Map(snapshot.domains.map((row) => [row.domain, row]));

  const results = [] as Array<{
    domain: string;
    provider: string;
    price: number | null;
    currency: string | null;
    message: string;
  }>;

  for (const domain of selected) {
    const row = byDomain.get(domain);
    if (!row) {
      results.push({
        domain,
        provider: "unknown",
        price: null,
        currency: null,
        message: "Domain not present in latest warmup-off scan set"
      });
      continue;
    }

    if (row.provider !== "spaceship") {
      results.push({
        domain,
        provider: row.provider,
        price: null,
        currency: null,
        message: "Domain is not hosted on Spaceship"
      });
      continue;
    }

    const price = await getSpaceshipRenewalPrice(domain, years);
    results.push({
      domain,
      provider: "spaceship",
      price: price.price,
      currency: price.currency,
      message: price.message
    });
  }

  logInfo("pricing.spaceship.completed", {
    requested: selected.length,
    returned: results.length,
    years
  });

  res.json({
    rows: results,
    totalEstimated: results.reduce((sum, row) => sum + (row.price ?? 0), 0)
  });
});
