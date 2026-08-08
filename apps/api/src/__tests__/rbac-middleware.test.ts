import { describe, it, expect, beforeAll } from "vitest";
import express from "express";
import request from "supertest";

beforeAll(() => {
  process.env.JWT_SECRET = "test_access_secret";
});

describe("RBAC middleware (requirePermission / requireRole)", () => {
  it("blocks a CASHIER from an inventory-write-only route", async () => {
    const { authenticate, requirePermission } = await import("../middleware/auth.js");
    const { signAccessToken } = await import("../lib/tokens.js");
    const { errorHandler } = await import("../middleware/errorHandler.js");

    const app = express();
    app.get("/inventory-config", authenticate, requirePermission("inventory:write"), (_req, res) =>
      res.json({ ok: true })
    );
    app.use(errorHandler);

    const token = signAccessToken({ sub: "u1", role: "CASHIER", email: "c@b.com" });
    const res = await request(app).get("/inventory-config").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("allows an INVENTORY_MANAGER to reach the same route", async () => {
    const { authenticate, requirePermission } = await import("../middleware/auth.js");
    const { signAccessToken } = await import("../lib/tokens.js");
    const { errorHandler } = await import("../middleware/errorHandler.js");

    const app = express();
    app.get("/inventory-config", authenticate, requirePermission("inventory:write"), (_req, res) =>
      res.json({ ok: true })
    );
    app.use(errorHandler);

    const token = signAccessToken({ sub: "u2", role: "INVENTORY_MANAGER", email: "i@b.com" });
    const res = await request(app).get("/inventory-config").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("rejects requests with no token at all", async () => {
    const { authenticate } = await import("../middleware/auth.js");
    const { errorHandler } = await import("../middleware/errorHandler.js");

    const app = express();
    app.get("/protected", authenticate, (_req, res) => res.json({ ok: true }));
    app.use(errorHandler);

    const res = await request(app).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("requireRole restricts audit-log-style routes to ADMIN only", async () => {
    const { authenticate, requireRole } = await import("../middleware/auth.js");
    const { signAccessToken } = await import("../lib/tokens.js");
    const { errorHandler } = await import("../middleware/errorHandler.js");

    const app = express();
    app.get("/audit-logs", authenticate, requireRole("ADMIN"), (_req, res) => res.json({ ok: true }));
    app.use(errorHandler);

    const pharmacistToken = signAccessToken({ sub: "u3", role: "PHARMACIST", email: "p@b.com" });
    const adminToken = signAccessToken({ sub: "u4", role: "ADMIN", email: "a@b.com" });

    const denied = await request(app).get("/audit-logs").set("Authorization", `Bearer ${pharmacistToken}`);
    expect(denied.status).toBe(403);

    const allowed = await request(app).get("/audit-logs").set("Authorization", `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
  });
});
