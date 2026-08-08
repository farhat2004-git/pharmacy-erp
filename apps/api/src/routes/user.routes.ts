import { Router } from "express";
import bcrypt from "bcryptjs";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { authenticate, requireRole, type AuthedRequest } from "../middleware/auth.js";
import { writeAuditLog } from "../services/audit.service.js";
import { z } from "zod";
import { NotFoundError } from "../lib/errors.js";

export const userRouter = Router();
userRouter.use(authenticate, requireRole("ADMIN"));

userRouter.get("/", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(ok(users));
  } catch (err) {
    next(err);
  }
});

const updateUserSchema = z.object({
  role: z.enum(["ADMIN", "PHARMACIST", "CASHIER", "INVENTORY_MANAGER", "CUSTOMER"]).optional(),
  isActive: z.boolean().optional(),
  name: z.string().optional(),
});

userRouter.patch("/:id", async (req: AuthedRequest, res, next) => {
  try {
    const body = updateUserSchema.parse(req.body);
    const before = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!before) throw new NotFoundError("User");

    const user = await prisma.user.update({ where: { id: req.params.id }, data: body });
    await writeAuditLog({
      userId: req.user!.id,
      action: "UPDATE_USER",
      entity: "User",
      entityId: user.id,
      oldValue: { role: before.role, isActive: before.isActive },
      newValue: { role: user.role, isActive: user.isActive },
    });
    res.json(ok({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }));
  } catch (err) {
    next(err);
  }
});

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "PHARMACIST", "CASHIER", "INVENTORY_MANAGER", "CUSTOMER"]),
});

userRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const body = createUserSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: { name: body.name, email: body.email, phone: body.phone, passwordHash, role: body.role },
    });
    await writeAuditLog({ userId: req.user!.id, action: "CREATE_USER", entity: "User", entityId: user.id });
    res.status(201).json(ok({ id: user.id, name: user.name, email: user.email, role: user.role }));
  } catch (err) {
    next(err);
  }
});
