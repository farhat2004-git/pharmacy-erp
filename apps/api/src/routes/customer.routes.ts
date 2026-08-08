import { Router } from "express";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { customerSchema } from "../lib/validators.js";
import { authenticate, requirePermission, type AuthedRequest } from "../middleware/auth.js";
import { NotFoundError } from "../lib/errors.js";
import { writeAuditLog } from "../services/audit.service.js";

export const customerRouter = Router();
customerRouter.use(authenticate);

customerRouter.get("/", requirePermission("customers:read"), async (req, res, next) => {
  try {
    const { search } = req.query as Record<string, string>;
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }
    const customers = await prisma.customer.findMany({ where, orderBy: { name: "asc" } });
    res.json(ok(customers));
  } catch (err) {
    next(err);
  }
});

customerRouter.get("/:id", requirePermission("customers:read"), async (req, res, next) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        sales: { orderBy: { saleDate: "desc" }, take: 20, include: { items: { include: { medicine: true } } } },
        prescriptions: { orderBy: { prescriptionDate: "desc" } },
        refills: { orderBy: { estimatedRefillDate: "asc" }, include: { medicine: true } },
        notifications: { orderBy: { createdAt: "desc" }, take: 30 },
      },
    });
    if (!customer) throw new NotFoundError("Customer");
    res.json(ok(customer));
  } catch (err) {
    next(err);
  }
});

customerRouter.post("/", requirePermission("customers:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = customerSchema.parse(req.body);
    const customer = await prisma.customer.create({
      data: { ...body, dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined },
    });
    await writeAuditLog({ userId: req.user!.id, action: "CREATE_CUSTOMER", entity: "Customer", entityId: customer.id });
    res.status(201).json(ok(customer));
  } catch (err) {
    next(err);
  }
});

customerRouter.patch("/:id", requirePermission("customers:write"), async (req: AuthedRequest, res, next) => {
  try {
    const body = customerSchema.partial().parse(req.body);
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: { ...body, dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined },
    });
    await writeAuditLog({ userId: req.user!.id, action: "UPDATE_CUSTOMER", entity: "Customer", entityId: customer.id });
    res.json(ok(customer));
  } catch (err) {
    next(err);
  }
});
