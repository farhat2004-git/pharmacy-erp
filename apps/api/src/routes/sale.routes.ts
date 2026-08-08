import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { createSaleSchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { createSale } from "../services/sale.service.js";
import { writeAuditLog } from "../services/audit.service.js";
import { NotFoundError } from "../lib/errors.js";

export const saleRouter = Router();
saleRouter.use(authenticate);

saleRouter.get("/", requirePermission("sales:read"), async (req, res, next) => {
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
      include: { customer: true, cashier: { select: { id: true, name: true } }, items: true },
      orderBy: { saleDate: "desc" },
      take: 200,
    });
    res.json(ok(sales));
  } catch (err) {
    next(err);
  }
});

saleRouter.get("/:id", requirePermission("sales:read"), async (req, res, next) => {
  try {
    const sale = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        cashier: { select: { id: true, name: true } },
        items: { include: { medicine: true, batch: true } },
      },
    });
    if (!sale) throw new NotFoundError("Sale");
    res.json(ok(sale));
  } catch (err) {
    next(err);
  }
});

saleRouter.post("/", requirePermission("sales:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = createSaleSchema.parse(req.body);
    const sale = await createSale({ ...body, cashierId: req.user!.id });
    await writeAuditLog({
      userId: req.user!.id,
      action: "CREATE_SALE",
      entity: "Sale",
      entityId: sale.id,
      newValue: { invoiceNumber: sale.invoiceNumber, total: sale.total },
    });
    res.status(201).json(ok(sale, "Sale completed"));
  } catch (err) {
    next(err);
  }
});
