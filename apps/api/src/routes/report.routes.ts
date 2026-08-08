import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate, requirePermission } from "../middleware/auth.js";
import { getExpiryReport, getLowStockMedicines } from "../services/inventory.service.js";

export const reportRouter = Router();
reportRouter.use(authenticate);

reportRouter.get("/sales", requirePermission("reports:read"), async (req, res, next) => {
  try {
    const { from, to } = req.query as Record<string, string>;
    const where: any = {};
    if (from || to) {
      where.saleDate = {};
      if (from) where.saleDate.gte = new Date(from);
      if (to) where.saleDate.lte = new Date(to);
    }

    const sales = await prisma.sale.findMany({
      where,
      include: { items: { include: { medicine: true } } },
    });

    const totalRevenue = sales.reduce((s: number, sale: any) => s + Number(sale.total), 0);
    const byPaymentMethod: Record<string, number> = {};
    const medicineCounts = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const sale of sales) {
      byPaymentMethod[sale.paymentMethod] = (byPaymentMethod[sale.paymentMethod] ?? 0) + Number(sale.total);
      for (const item of sale.items) {
        const existing = medicineCounts.get(item.medicineId) ?? {
          name: item.medicine.name,
          qty: 0,
          revenue: 0,
        };
        existing.qty += item.quantity;
        existing.revenue += Number(item.total);
        medicineCounts.set(item.medicineId, existing);
      }
    }

    const topMedicines = Array.from(medicineCounts.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    res.json(
      ok({
        totalRevenue,
        transactionCount: sales.length,
        byPaymentMethod,
        topMedicines,
      })
    );
  } catch (err) {
    next(err);
  }
});

reportRouter.get("/purchases", requirePermission("reports:read"), async (req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({ include: { supplier: true } });
    const totalSpend = purchases.reduce((s: number, p: any) => s + Number(p.total), 0);

    const bySupplier = new Map<string, { name: string; total: number }>();
    for (const p of purchases) {
      const existing = bySupplier.get(p.supplierId) ?? { name: p.supplier.name, total: 0 };
      existing.total += Number(p.total);
      bySupplier.set(p.supplierId, existing);
    }

    res.json(
      ok({
        totalSpend,
        purchaseCount: purchases.length,
        bySupplier: Array.from(bySupplier.values()).sort((a, b) => b.total - a.total),
      })
    );
  } catch (err) {
    next(err);
  }
});

reportRouter.get("/inventory", requirePermission("reports:read"), async (_req, res, next) => {
  try {
    const [batches, lowStock, expiry] = await Promise.all([
      prisma.medicineBatch.findMany(),
      getLowStockMedicines(),
      getExpiryReport(),
    ]);

    const totalInventoryValue = batches.reduce(
      (sum: number, b: any) => sum + b.remainingQuantity * Number(b.sellingPrice),
      0
    );

    res.json(
      ok({
        totalInventoryValue,
        lowStockCount: lowStock.length,
        outOfStockCount: lowStock.filter((m: any) => m.totalStock === 0).length,
        expired: expiry.EXPIRED.length,
        expiringSoon: expiry.CRITICAL.length + expiry.WARNING.length,
      })
    );
  } catch (err) {
    next(err);
  }
});

reportRouter.get("/refills", requirePermission("reports:read"), async (_req, res, next) => {
  try {
    const [upcoming, completed, overdue, notifications] = await Promise.all([
      prisma.refill.count({ where: { status: "UPCOMING" } }),
      prisma.refill.count({ where: { status: "COMPLETED" } }),
      prisma.refill.count({ where: { status: "OVERDUE" } }),
      prisma.notification.findMany({ where: { refillId: { not: null } } }),
    ]);

    const sent = notifications.filter((n: any) => n.status === "SENT" || n.status === "READ").length;
    const successRate = notifications.length ? Math.round((sent / notifications.length) * 100) : 0;

    res.json(ok({ upcoming, completed, overdue, notificationSuccessRate: successRate }));
  } catch (err) {
    next(err);
  }
});
