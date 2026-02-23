import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/security.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: { username: string };
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const raw = req.headers.authorization;
  if (!raw?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing auth token" });
    return;
  }

  const token = raw.slice("Bearer ".length);
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: "Invalid auth token" });
  }
}
