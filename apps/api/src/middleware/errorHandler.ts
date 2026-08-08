import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { fail } from "@pharmacy-erp/shared";
import { AppError } from "../lib/errors.js";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json(fail("NOT_FOUND", "Route not found"));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res
      .status(422)
      .json(fail("VALIDATION_ERROR", "Invalid request payload", err.flatten()));
  }

  if (err instanceof AppError) {
    return res.status(err.status).json(fail(err.code, err.message, err.details));
  }

  // Prisma known errors (duplicate keys etc.)
  if (typeof err === "object" && err !== null && "code" in err) {
    const prismaErr = err as { code?: string; meta?: unknown };
    if (prismaErr.code === "P2002") {
      return res
        .status(409)
        .json(fail("DUPLICATE_RECORD", "A record with this value already exists", prismaErr.meta));
    }
    if (prismaErr.code === "P2025") {
      return res.status(404).json(fail("NOT_FOUND", "Record not found"));
    }
  }

  // Never leak stack traces to the client.
  console.error("[unhandled error]", err);
  return res.status(500).json(fail("INTERNAL_ERROR", "Something went wrong. Please try again."));
}
