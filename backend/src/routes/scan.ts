import { Router } from "express";
import { ScanRunModel } from "../models/ScanRun.js";
import { buildDomainSnapshot } from "../services/domainPipeline.js";
import { logError, logInfo } from "../utils/logger.js";

export const scanRouter = Router();

scanRouter.post("/run", async (_req, res) => {
  const startedAt = new Date();
  logInfo("scan.run.started", { startedAt: startedAt.toISOString() });
  const scan = await ScanRunModel.create({
    startedAt,
    completedAt: null,
    status: "processing",
    totals: {
      inboxesSeen: 0,
      warmupOffInboxes: 0,
      uniqueDomains: 0
    },
    domains: []
  });

  try {
    const snapshot = await buildDomainSnapshot(1);
    scan.status = "completed";
    scan.completedAt = new Date();
    scan.totals = {
      inboxesSeen: snapshot.inboxesSeen,
      warmupOffInboxes: snapshot.warmupOffInboxes,
      uniqueDomains: snapshot.domains.length
    };
    scan.set("domains", snapshot.domains.map((d) => ({
      ...d,
      expiryAt: d.expiryAt ? new Date(d.expiryAt) : null
    })));
    await scan.save();
    logInfo("scan.run.completed", { runId: String(scan._id), totals: scan.totals });

    res.json({
      runId: String(scan._id),
      totals: scan.totals,
      domains: snapshot.domains
    });
  } catch (error) {
    logError("scan.run.failed", error, { runId: String(scan._id) });
    scan.status = "failed";
    scan.completedAt = new Date();
    scan.failureReason = error instanceof Error ? error.message : "Unknown scan error";
    await scan.save();
    res.status(500).json({ error: scan.failureReason });
  }
});

scanRouter.get("/latest", async (_req, res) => {
  const latest = await ScanRunModel.findOne({ status: "completed" }).sort({ createdAt: -1 }).lean();
  if (!latest) {
    res.status(404).json({ error: "No completed scan found" });
    return;
  }
  res.json(latest);
});
