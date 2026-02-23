import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function issueToken(username: string): string {
  return jwt.sign({ username }, config.jwtSecret, { expiresIn: "12h" });
}

export function verifyToken(token: string): { username: string } {
  return jwt.verify(token, config.jwtSecret) as { username: string };
}
