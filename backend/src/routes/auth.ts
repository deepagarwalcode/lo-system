import { Router } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { UserModel } from "../models/User.js";
import { issueToken, verifyPassword } from "../utils/security.js";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { username, password } = parsed.data;

  const user = await UserModel.findOne({ username });
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = issueToken(username);
  res.json({ token, username });
});

authRouter.get("/health", (_req, res) => {
  res.json({ ok: true, env: config.nodeEnv });
});
