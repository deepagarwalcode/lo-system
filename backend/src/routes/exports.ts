import { Router } from "express";
import { buildDomainSnapshot } from "../services/domainPipeline.js";
import { fetchSmartleadEmailAccounts, hasWarmupIssue } from "../services/smartlead.js";
import { logInfo } from "../utils/logger.js";

function csvEscape(value: string | number | null): string {
  if (value === null) {
    return "";
  }
  const text = String(value);
  if (text.includes(",") || text.includes("\n") || text.includes("\"")) {
    return `"${text.replace(/"/g, "\"\"")}"`;
  }
  return text;
}

function toCsv(headers: string[], rows: Array<Array<string | number | null>>): string {
  const lines = [headers.map((h) => csvEscape(h)).join(",")];
  for (const row of rows) {
    lines.push(row.map((v) => csvEscape(v)).join(","));
  }
  return `${lines.join("\n")}\n`;
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export const exportsRouter = Router();

exportsRouter.get("/inboxes.csv", async (_req, res) => {
  const accounts = await fetchSmartleadEmailAccounts();
  const affected = accounts.filter((account) => hasWarmupIssue(account));

  const csv = toCsv(
    ["inbox_id", "email", "warmup_status"],
    affected.map((account) => [account.id, account.from_email, account.warmup_details?.status ?? "UNKNOWN"])
  );

  logInfo("exports.inboxes.completed", { total: affected.length });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename=affected-inboxes-${stamp()}.csv`);
  res.send(csv);
});

exportsRouter.get("/domains.csv", async (_req, res) => {
  const snapshot = await buildDomainSnapshot(1);

  const csv = toCsv(
    ["domain", "provider", "days_left", "expiry_date"],
    snapshot.domains.map((row) => [row.domain, row.provider, row.daysToExpiry, row.expiryAt])
  );

  logInfo("exports.domains.completed", { total: snapshot.domains.length });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename=affected-domains-${stamp()}.csv`);
  res.send(csv);
});
