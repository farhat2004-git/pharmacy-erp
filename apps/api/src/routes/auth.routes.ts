import { Router } from "express";
import bcrypt from "bcryptjs";
import { ok } from "@pharmacy-erp/shared";
import { prisma } from "../lib/prisma.js";
import { loginSchema, registerSchema } from "../lib/validators.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken, refreshExpiryDate } from "../lib/tokens.js";
import { UnauthorizedError, ConflictError } from "../lib/errors.js";
import { writeAuditLog } from "../services/audit.service.js";
import { authenticate, type AuthedRequest } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw new ConflictError("Email already registered");

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        passwordHash,
        role: body.role ?? "CASHIER",
      },
    });

    await writeAuditLog({ userId: user.id, action: "REGISTER", entity: "User", entityId: user.id });

    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    res.status(201).json(
      ok({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, accessToken })
    );
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.isActive) throw new UnauthorizedError("Invalid credentials");

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    const refreshToken = signRefreshToken(user.id);

    await prisma.refreshToken.create({
      data: { token: refreshToken, userId: user.id, expiresAt: refreshExpiryDate() },
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json(
      ok({
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        accessToken,
        refreshToken,
      })
    );
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", async (req, res, next) => {
  try {
    const token = req.body?.refreshToken ?? req.cookies?.refreshToken;
    if (!token) throw new UnauthorizedError("Missing refresh token");

    const stored = await prisma.refreshToken.findUnique({ where: { token } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const payload = verifyRefreshToken(token);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: payload.sub } });

    // Refresh token rotation: revoke old, issue new.
    await prisma.refreshToken.update({ where: { token }, data: { revoked: true } });
    const newRefreshToken = signRefreshToken(user.id);
    await prisma.refreshToken.create({
      data: { token: newRefreshToken, userId: user.id, expiresAt: refreshExpiryDate() },
    });

    const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
    res.json(ok({ accessToken, refreshToken: newRefreshToken }));
  } catch (err) {
    next(new UnauthorizedError("Invalid refresh token"));
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const token = req.body?.refreshToken ?? req.cookies?.refreshToken;
    if (token) {
      await prisma.refreshToken.updateMany({ where: { token }, data: { revoked: true } });
    }
    res.clearCookie("refreshToken");
    res.json(ok(null, "Logged out"));
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", authenticate, async (req: AuthedRequest, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    res.json(
      ok({ id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone })
    );
  } catch (err) {
    next(err);
  }
});
