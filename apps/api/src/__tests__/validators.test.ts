import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  medicineSchema,
  createSaleSchema,
  createPurchaseSchema,
} from "../lib/validators.js";

describe("registerSchema", () => {
  it("accepts a valid registration payload", () => {
    const result = registerSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "SuperSecret1",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Jane Doe",
      email: "not-an-email",
      password: "SuperSecret1",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires both email and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.com" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x" }).success).toBe(true);
  });
});

describe("medicineSchema", () => {
  it("requires a name", () => {
    expect(medicineSchema.safeParse({}).success).toBe(false);
    expect(medicineSchema.safeParse({ name: "Paracetamol" }).success).toBe(true);
  });
});

describe("createSaleSchema", () => {
  it("requires at least one item and a valid payment method", () => {
    expect(
      createSaleSchema.safeParse({ items: [], paymentMethod: "CASH" }).success
    ).toBe(false);

    const validItem = { medicineId: "3fae5b8e-8f2a-4b1a-9e7d-111111111111", quantity: 2 };
    expect(
      createSaleSchema.safeParse({ items: [validItem], paymentMethod: "CASH" }).success
    ).toBe(true);

    expect(
      createSaleSchema.safeParse({ items: [validItem], paymentMethod: "BITCOIN" }).success
    ).toBe(false);
  });
});

describe("createPurchaseSchema", () => {
  it("requires supplierId and at least one valid item", () => {
    const item = {
      medicineId: "3fae5b8e-8f2a-4b1a-9e7d-111111111111",
      batchNumber: "B1",
      expiryDate: "2027-01-01",
      purchasePrice: 10,
      sellingPrice: 15,
      quantity: 100,
    };
    expect(
      createPurchaseSchema.safeParse({
        supplierId: "3fae5b8e-8f2a-4b1a-9e7d-222222222222",
        items: [item],
      }).success
    ).toBe(true);

    expect(createPurchaseSchema.safeParse({ supplierId: "not-a-uuid", items: [item] }).success).toBe(
      false
    );
  });
});
