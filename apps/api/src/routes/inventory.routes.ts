import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate, requirePermission } from "../middleware/auth.js";
import { getLowStockMedicines, getExpiryReport } from "../services/inventory.service.js";

export const inventoryRouter = Router();
inventoryRouter.use(authenticate);

inventoryRouter.get("/", requirePermission("inventory:read"), async (_req, res, next) => {
  try {
    const batches = await prisma.medicineBatch.findMany({
      include: { medicine: true, supplier: true },
      orderBy: { expiryDate: "asc" },
    });
    res.json(ok(batches));
  } catch (err) {
    next(err);
  }
});

inventoryRouter.get("/low-stock", requirePermission("inventory:read"), async (_req, res, next) => {
  try {
    const meds = await getLowStockMedicines();
    res.json(ok(meds));
  } catch (err) {
    next(err);
  }
});

inventoryRouter.get("/expiry", requirePermission("inventory:read"), async (_req, res, next) => {
  try {
    const report = await getExpiryReport();
    res.json(
      ok({
        expired: report.EXPIRED,
        critical: report.CRITICAL,
        warning: report.WARNING,
        safe: report.SAFE,
        counts: {
          expired: report.EXPIRED.length,
          critical: report.CRITICAL.length,
          warning: report.WARNING.length,
          safe: report.SAFE.length,
        },
      })
    );
  } catch (err) {
    next(err);
  }
});

inventoryRouter.get("/movements", requirePermission("inventory:read"), async (req, res, next) => {
  try {
    const { medicineId } = req.query as Record<string, string>;
    const movements = await prisma.stockMovement.findMany({
      where: medicineId ? { medicineId } : undefined,
      include: { medicine: true, batch: true, user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json(ok(movements));
  } catch (err) {
    next(err);
  }
});
