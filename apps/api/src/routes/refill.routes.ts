import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { refillUpdateSchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { NotFoundError } from "../lib/errors.js";
import { writeAuditLog } from "../services/audit.service.js";
import { runRefillReminderSweep } from "../workers/notification.worker.js";

export const refillRouter = Router();
refillRouter.use(authenticate);

refillRouter.get("/", requirePermission("refills:read"), async (req, res, next) => {
  try {
    const { status } = req.query as Record<string, string>;
    const refills = await prisma.refill.findMany({
      where: status ? { status: status as any } : undefined,
      include: { customer: true, medicine: true },
      orderBy: { estimatedRefillDate: "asc" },
    });
    res.json(ok(refills));
  } catch (err) {
    next(err);
  }
});

refillRouter.get("/upcoming", requirePermission("refills:read"), async (_req, res, next) => {
  try {
    const in14Days = new Date();
    in14Days.setDate(in14Days.getDate() + 14);
    const refills = await prisma.refill.findMany({
      where: {
        status: { in: ["UPCOMING", "DUE", "OVERDUE"] },
        estimatedRefillDate: { lte: in14Days },
      },
      include: { customer: true, medicine: true },
      orderBy: { estimatedRefillDate: "asc" },
    });
    res.json(ok(refills));
  } catch (err) {
    next(err);
  }
});

refillRouter.patch("/:id", requirePermission("refills:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = refillUpdateSchema.parse(req.body);
    const before = await prisma.refill.findUnique({ where: { id: req.params.id } });
    if (!before) throw new NotFoundError("Refill");

    const refill = await prisma.refill.update({
      where: { id: req.params.id },
      data: {
        status: body.status,
        manualOverrideDate: body.manualOverrideDate ? new Date(body.manualOverrideDate) : undefined,
        reminderChannels: body.reminderChannels,
      },
    });

    await writeAuditLog({
      userId: req.user!.id,
      action: "UPDATE_REFILL",
      entity: "Refill",
      entityId: refill.id,
      oldValue: before,
      newValue: refill,
    });

    res.json(ok(refill));
  } catch (err) {
    next(err);
  }
});

// Admin/pharmacist can manually trigger the reminder sweep (useful for demos).
refillRouter.post("/run-reminder-sweep", requirePermission("refills:write"), async (_req, res, next) => {
  try {
    const result = await runRefillReminderSweep();
    res.json(ok(result, "Reminder sweep complete"));
  } catch (err) {
    next(err);
  }
});
