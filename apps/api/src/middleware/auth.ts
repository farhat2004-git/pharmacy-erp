import type { NextFunction, Request, Response } from "express";
import { hasPermission, type Role } from "@pharmacy-erp/shared";
import { verifyAccessToken } from "../lib/tokens.js";
import { UnauthorizedError, ForbiddenError } from "../lib/errors.js";

export interface AuthedRequest extends Request {
  user?: { id: string; role: Role; email: string };
}

export function authenticate(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new UnauthorizedError("Missing access token"));
  }
  const token = header.slice("Bearer ".length);
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role, email: payload.email };
    next();
  } catch {
    next(new UnauthorizedError("Invalid or expired access token"));
  }
}

/** Restricts a route to users holding one of the given roles. */
export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(`Requires one of roles: ${roles.join(", ")}`));
    }
    next();
  };
}

/** Restricts a route to users whose role grants a specific permission string. */
export function requirePermission(permission: string) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!hasPermission(req.user.role, permission)) {
      return next(new ForbiddenError(`Missing permission: ${permission}`));
    }
    next();
  };
}
