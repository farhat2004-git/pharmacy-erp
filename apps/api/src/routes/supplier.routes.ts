import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { supplierSchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { NotFoundError } from "../lib/errors.js";
import { writeAuditLog } from "../services/audit.service.js";

export const supplierRouter = Router();
supplierRouter.use(authenticate);

supplierRouter.get("/", requirePermission("suppliers:read"), async (_req, res, next) => {
  try {
    const suppliers = await prisma.supplier.findMany({ orderBy: { name: "asc" } });
    res.json(ok(suppliers));
  } catch (err) {
    next(err);
  }
});

supplierRouter.get("/:id", requirePermission("suppliers:read"), async (req, res, next) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id },
      include: { purchases: { orderBy: { purchaseDate: "desc" }, take: 20 } },
    });
    if (!supplier) throw new NotFoundError("Supplier");
    res.json(ok(supplier));
  } catch (err) {
    next(err);
  }
});

supplierRouter.post("/", requirePermission("suppliers:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = supplierSchema.parse(req.body);
    const supplier = await prisma.supplier.create({ data: body });
    await writeAuditLog({ userId: req.user!.id, action: "CREATE_SUPPLIER", entity: "Supplier", entityId: supplier.id });
    res.status(201).json(ok(supplier));
  } catch (err) {
    next(err);
  }
});

supplierRouter.patch("/:id", requirePermission("suppliers:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = supplierSchema.partial().parse(req.body);
    const supplier = await prisma.supplier.update({ where: { id: req.params.id }, data: body });
    await writeAuditLog({ userId: req.user!.id, action: "UPDATE_SUPPLIER", entity: "Supplier", entityId: supplier.id });
    res.json(ok(supplier));
  } catch (err) {
    next(err);
  }
});
