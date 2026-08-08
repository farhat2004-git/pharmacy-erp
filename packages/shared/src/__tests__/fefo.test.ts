import { describe, it, expect } from "vitest";
import { allocateFefo, classifyExpiry, InsufficientStockError } from "../fefo";

describe("allocateFefo", () => {
  const now = new Date("2026-07-28");

  it("selects the earliest-expiring batch first", () => {
    const batches = [
      { id: "far", expiryDate: new Date("2027-06-01"), remainingQuantity: 100 },
      { id: "near", expiryDate: new Date("2026-09-01"), remainingQuantity: 100 },
      { id: "mid", expiryDate: new Date("2026-12-01"), remainingQuantity: 100 },
    ];
    const allocations = allocateFefo(batches, 50, now);
    expect(allocations).toEqual([{ batchId: "near", quantity: 50 }]);
  });

  it("spills into the next-earliest batch when the first is insufficient", () => {
    const batches = [
      { id: "near", expiryDate: new Date("2026-09-01"), remainingQuantity: 20 },
      { id: "mid", expiryDate: new Date("2026-12-01"), remainingQuantity: 100 },
    ];
    const allocations = allocateFefo(batches, 50, now);
    expect(allocations).toEqual([
      { batchId: "near", quantity: 20 },
      { batchId: "mid", quantity: 30 },
    ]);
  });

  it("excludes already-expired batches entirely", () => {
    const batches = [
      { id: "expired", expiryDate: new Date("2026-01-01"), remainingQuantity: 500 },
      { id: "valid", expiryDate: new Date("2026-12-01"), remainingQuantity: 10 },
    ];
    const allocations = allocateFefo(batches, 10, now);
    expect(allocations).toEqual([{ batchId: "valid", quantity: 10 }]);
  });

  it("throws InsufficientStockError when total usable stock is too low", () => {
    const batches = [{ id: "a", expiryDate: new Date("2026-12-01"), remainingQuantity: 5 }];
    expect(() => allocateFefo(batches, 10, now)).toThrow(InsufficientStockError);
  });

  it("does not allow selling more than available even across multiple batches", () => {
    const batches = [
      { id: "a", expiryDate: new Date("2026-12-01"), remainingQuantity: 5 },
      { id: "b", expiryDate: new Date("2027-01-01"), remainingQuantity: 3 },
    ];
    expect(() => allocateFefo(batches, 9, now)).toThrow(InsufficientStockError);
  });
});

describe("classifyExpiry", () => {
  const now = new Date("2026-07-28");

  it("classifies past dates as EXPIRED", () => {
    expect(classifyExpiry(new Date("2026-07-01"), now)).toBe("EXPIRED");
  });

  it("classifies <=30 days out as CRITICAL", () => {
    expect(classifyExpiry(new Date("2026-08-20"), now)).toBe("CRITICAL");
  });

  it("classifies <=90 days out as WARNING", () => {
    expect(classifyExpiry(new Date("2026-10-15"), now)).toBe("WARNING");
  });

  it("classifies >90 days out as SAFE", () => {
    expect(classifyExpiry(new Date("2027-06-01"), now)).toBe("SAFE");
  });
});
