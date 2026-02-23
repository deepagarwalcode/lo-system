import mongoose from "mongoose";

const domainSnapshotSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true },
    provider: { type: String, required: true },
    found: { type: Boolean, required: true },
    isPremium: { type: Boolean, default: null },
    sourceEmailCount: { type: Number, required: true },
    sourceEmails: { type: [String], required: true },
    expiryAt: { type: Date, default: null },
    daysToExpiry: { type: Number, default: null },
    riskBucket: { type: String, default: null },
    warmupOffInboxes: { type: Number, required: true },
    notes: { type: [String], default: [] }
  },
  { _id: false }
);

const scanRunSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, default: null },
    status: { type: String, enum: ["processing", "completed", "failed"], required: true },
    totals: {
      inboxesSeen: { type: Number, required: true },
      warmupOffInboxes: { type: Number, required: true },
      uniqueDomains: { type: Number, required: true }
    },
    domains: { type: [domainSnapshotSchema], required: true },
    failureReason: { type: String, default: null }
  },
  { timestamps: true }
);

export const ScanRunModel = mongoose.model("ScanRun", scanRunSchema);
