import { describe, it, expect } from "vitest";
import { hasPermission } from "../enums";

describe("hasPermission (RBAC)", () => {
  it("grants ADMIN every permission via wildcard", () => {
    expect(hasPermission("ADMIN", "medicines:write")).toBe(true);
    expect(hasPermission("ADMIN", "anything:whatsoever")).toBe(true);
  });

  it("allows PHARMACIST to manage medicines and sales", () => {
    expect(hasPermission("PHARMACIST", "medicines:write")).toBe(true);
    expect(hasPermission("PHARMACIST", "sales:write")).toBe(true);
    expect(hasPermission("PHARMACIST", "refills:write")).toBe(true);
  });

  it("blocks CASHIER from inventory configuration", () => {
    expect(hasPermission("CASHIER", "inventory:write")).toBe(false);
    expect(hasPermission("CASHIER", "medicines:write")).toBe(false);
  });

  it("allows CASHIER to manage sales and customers", () => {
    expect(hasPermission("CASHIER", "sales:write")).toBe(true);
    expect(hasPermission("CASHIER", "customers:write")).toBe(true);
  });

  it("allows INVENTORY_MANAGER to manage purchases/suppliers but not sales", () => {
    expect(hasPermission("INVENTORY_MANAGER", "purchases:write")).toBe(true);
    expect(hasPermission("INVENTORY_MANAGER", "suppliers:write")).toBe(true);
    expect(hasPermission("INVENTORY_MANAGER", "sales:write")).toBe(false);
  });

  it("restricts CUSTOMER to read-only own-data permissions", () => {
    expect(hasPermission("CUSTOMER", "refills:read:own")).toBe(true);
    expect(hasPermission("CUSTOMER", "medicines:write")).toBe(false);
    expect(hasPermission("CUSTOMER", "sales:write")).toBe(false);
  });
});
