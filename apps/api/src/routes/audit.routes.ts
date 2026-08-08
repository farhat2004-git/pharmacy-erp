import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate, requireRole } from "../middleware/auth.js";

export const auditRouter = Router();
auditRouter.use(authenticate, requireRole("ADMIN"));

auditRouter.get("/", async (req, res, next) => {
  try {
    const { entity } = req.query as Record<string, string>;
    const logs = await prisma.auditLog.findMany({
      where: entity ? { entity } : undefined,
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json(ok(logs));
  } catch (err) {
    next(err);
  }
});
