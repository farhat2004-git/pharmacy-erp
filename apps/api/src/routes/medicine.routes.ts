import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { medicineSchema, categorySchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { NotFoundError } from "../lib/errors.js";
import { writeAuditLog } from "../services/audit.service.js";

export const medicineRouter = Router();
medicineRouter.use(authenticate);

// ---- Categories ----
medicineRouter.get("/categories", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.json(ok(categories));
  } catch (err) {
    next(err);
  }
});

medicineRouter.post("/categories", requirePermission("medicines:write"), async (req, res, next) => {
  try {
    const body = categorySchema.parse(req.body);
    const category = await prisma.category.create({ data: body });
    res.status(201).json(ok(category));
  } catch (err) {
    next(err);
  }
});

// ---- Medicines ----
medicineRouter.get("/", async (req, res, next) => {
  try {
    const { search, categoryId, page = "1", pageSize = "20" } = req.query as Record<string, string>;
    const take = Math.min(Number(pageSize) || 20, 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const where: any = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { genericName: { contains: search, mode: "insensitive" } },
        { brandName: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;

    const [items, total] = await Promise.all([
      prisma.medicine.findMany({
        where,
        include: { category: true, batches: true },
        orderBy: { name: "asc" },
        take,
        skip,
      }),
      prisma.medicine.count({ where }),
    ]);

    const withStock = items.map((m: any) => ({
      ...m,
      totalStock: m.batches
        .filter((b: any) => b.expiryDate > new Date())
        .reduce((s: number, b: any) => s + b.remainingQuantity, 0),
    }));

    res.json(ok(withStock, undefined, { total, page: Number(page), pageSize: take }));
  } catch (err) {
    next(err);
  }
});

medicineRouter.get("/:id", async (req, res, next) => {
  try {
    const medicine = await prisma.medicine.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        batches: { orderBy: { expiryDate: "asc" } },
        stockMovements: { orderBy: { createdAt: "desc" }, take: 50 },
      },
    });
    if (!medicine) throw new NotFoundError("Medicine");
    res.json(ok(medicine));
  } catch (err) {
    next(err);
  }
});

medicineRouter.post("/", requirePermission("medicines:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = medicineSchema.parse(req.body);
    const medicine = await prisma.medicine.create({ data: body });
    await writeAuditLog({
      userId: req.user!.id,
      action: "CREATE_MEDICINE",
      entity: "Medicine",
      entityId: medicine.id,
      newValue: medicine,
    });
    res.status(201).json(ok(medicine));
  } catch (err) {
    next(err);
  }
});

medicineRouter.patch("/:id", requirePermission("medicines:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = medicineSchema.partial().parse(req.body);
    const before = await prisma.medicine.findUnique({ where: { id: req.params.id } });
    if (!before) throw new NotFoundError("Medicine");

    const medicine = await prisma.medicine.update({ where: { id: req.params.id }, data: body });
    await writeAuditLog({
      userId: req.user!.id,
      action: "UPDATE_MEDICINE",
      entity: "Medicine",
      entityId: medicine.id,
      oldValue: before,
      newValue: medicine,
    });
    res.json(ok(medicine));
  } catch (err) {
    next(err);
  }
});

medicineRouter.delete("/:id", requirePermission("medicines:write"), async (req: AuthedRequest, res, next) => {
  try {
    const medicine = await prisma.medicine.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    await writeAuditLog({
      userId: req.user!.id,
      action: "DEACTIVATE_MEDICINE",
      entity: "Medicine",
      entityId: medicine.id,
    });
    res.json(ok(medicine, "Medicine deactivated"));
  } catch (err) {
    next(err);
  }
});
