import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { createPurchaseSchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { createPurchase } from "../services/purchase.service.js";
import { writeAuditLog } from "../services/audit.service.js";
import { NotFoundError } from "../lib/errors.js";

export const purchaseRouter = Router();
purchaseRouter.use(authenticate);

purchaseRouter.get("/", requirePermission("purchases:read"), async (_req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({
      include: { supplier: true, items: true },
      orderBy: { purchaseDate: "desc" },
      take: 100,
    });
    res.json(ok(purchases));
  } catch (err) {
    next(err);
  }
});

purchaseRouter.get("/:id", requirePermission("purchases:read"), async (req, res, next) => {
  try {
    const purchase = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { supplier: true, items: { include: { medicine: true, batch: true } }, createdBy: { select: { id: true, name: true } } },
    });
    if (!purchase) throw new NotFoundError("Purchase");
    res.json(ok(purchase));
  } catch (err) {
    next(err);
  }
});

purchaseRouter.post("/", requirePermission("purchases:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = createPurchaseSchema.parse(req.body);
    const purchase = await createPurchase({ ...body, createdById: req.user!.id });
    await writeAuditLog({
      userId: req.user!.id,
      action: "CREATE_PURCHASE",
      entity: "Purchase",
      entityId: purchase.id,
      newValue: { purchaseNumber: purchase.purchaseNumber, total: purchase.total },
    });
    res.status(201).json(ok(purchase));
  } catch (err) {
    next(err);
  }
});
