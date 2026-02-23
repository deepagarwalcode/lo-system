import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { connectDb } from "./db.js";
import { requireAuth } from "./middleware/auth.js";
import { UserModel } from "./models/User.js";
import { authRouter } from "./routes/auth.js";
import { exportsRouter } from "./routes/exports.js";
import { pricingRouter } from "./routes/pricing.js";
import { scanRouter } from "./routes/scan.js";
import { hashPassword } from "./utils/security.js";

async function ensureDefaultUser(): Promise<void> {
  const existing = await UserModel.findOne({ username: config.appUsername });
  if (existing) {
    return;
  }

  const passwordHash = await hashPassword(config.appPassword);
  await UserModel.create({
    username: config.appUsername,
    passwordHash
  });
}

async function main(): Promise<void> {
  await connectDb();
  await ensureDefaultUser();

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use("/api/auth", authRouter);
  app.use("/api/exports", requireAuth, exportsRouter);
  app.use("/api/scan", requireAuth, scanRouter);
  app.use("/api/pricing", requireAuth, pricingRouter);

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend listening on http://localhost:${config.port}`);
  });
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
