import jwt from "jsonwebtoken";
import type { Role } from "@pharmacy-erp/shared";

const ACCESS_SECRET = process.env.JWT_SECRET ?? "dev_access_secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev_refresh_secret";
const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN ?? "15m";
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN ?? "7d";

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  email: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES_IN } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, ACCESS_SECRET) as AccessTokenPayload;
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, {
    expiresIn: REFRESH_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyRefreshToken(token: string): { sub: string } {
  return jwt.verify(token, REFRESH_SECRET) as { sub: string };
}

export function refreshExpiryDate(): Date {
  // Mirrors REFRESH_EXPIRES_IN ("7d" style) - simple day-based parser.
  const match = /^(\d+)([smhd])$/.exec(REFRESH_EXPIRES_IN);
  const amount = match ? Number(match[1]) : 7;
  const unit = match ? match[2] : "d";
  const ms =
    unit === "s" ? amount * 1000
    : unit === "m" ? amount * 60 * 1000
    : unit === "h" ? amount * 60 * 60 * 1000
    : amount * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + ms);
}
