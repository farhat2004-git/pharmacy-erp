import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate, type AuthedRequest } from "../middleware/auth.js";
import { NotFoundError } from "../lib/errors.js";

export const notificationRouter = Router();
notificationRouter.use(authenticate);

// Returns notifications for the given customerId (staff) or the caller's own
// customer profile (customer role).
notificationRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    let customerId = req.query.customerId as string | undefined;

    if (req.user!.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({ where: { userId: req.user!.id } });
      customerId = customer?.id;
    }
    if (!customerId) return res.json(ok([]));

    const notifications = await prisma.notification.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json(ok(notifications));
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch("/:id/read", async (req, res, next) => {
  try {
    const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!notification) throw new NotFoundError("Notification");

    const updated = await prisma.notification.update({
      where: { id: req.params.id },
      data: { status: "READ", readAt: new Date() },
    });
    res.json(ok(updated));
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch("/mark-all-read", async (req: AuthedRequest, res, next) => {
  try {
    let customerId = req.body?.customerId as string | undefined;
    if (req.user!.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({ where: { userId: req.user!.id } });
      customerId = customer?.id;
    }
    if (!customerId) return res.json(ok(null));

    await prisma.notification.updateMany({
      where: { customerId, status: { not: "READ" } },
      data: { status: "READ", readAt: new Date() },
    });
    res.json(ok(null, "All notifications marked as read"));
  } catch (err) {
    next(err);
  }
});
