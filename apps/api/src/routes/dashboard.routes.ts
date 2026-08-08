import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { getLowStockMedicines, getExpiryReport } from "../services/inventory.service.js";

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

dashboardRouter.get("/summary", async (req, res, next) => {
  try {
    const { from, to } = req.query as Record<string, string>;
    const startOfToday = from ? new Date(from) : new Date(new Date().setHours(0, 0, 0, 0));
    const endOfToday = to ? new Date(to) : new Date(new Date().setHours(23, 59, 59, 999));

    const [salesToday, lowStock, expiry, pendingRefills, recentSales] = await Promise.all([
      prisma.sale.findMany({ where: { saleDate: { gte: startOfToday, lte: endOfToday } } }),
      getLowStockMedicines(),
      getExpiryReport(),
      prisma.refill.count({ where: { status: { in: ["UPCOMING", "DUE", "OVERDUE"] } } }),
      prisma.sale.findMany({
        orderBy: { saleDate: "desc" },
        take: 10,
        include: { customer: true, items: true },
      }),
    ]);

    const revenueToday = salesToday.reduce((sum: number, s: { total: unknown }) => sum + Number(s.total), 0);

    res.json(
      ok({
        revenueToday,
        salesCountToday: salesToday.length,
        lowStockCount: lowStock.length,
        expiringSoonCount: expiry.CRITICAL.length + expiry.WARNING.length,
        expiredCount: expiry.EXPIRED.length,
        pendingRefillsCount: pendingRefills,
        recentSales,
        lowStockMedicines: lowStock.slice(0, 10),
      })
    );
  } catch (err) {
    next(err);
  }
});

dashboardRouter.get("/sales-overview", async (req, res, next) => {
  try {
    const days = Number((req.query.days as string) ?? 14);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const sales = await prisma.sale.findMany({
      where: { saleDate: { gte: since } },
      select: { saleDate: true, total: true },
    });

    const byDay = new Map<string, number>();
    for (const s of sales) {
      const key = s.saleDate.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + Number(s.total));
    }

    const series = Array.from(byDay.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json(ok(series));
  } catch (err) {
    next(err);
  }
});
