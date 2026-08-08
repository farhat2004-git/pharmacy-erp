import { describe, it, expect } from "vitest";
import { calculateRefill, deriveRefillStatus, reminderMilestoneForToday } from "../refill";

describe("calculateRefill", () => {
  it("computes 30-day supply for qty=30, dosage=1/day", () => {
    const purchaseDate = new Date("2026-08-01T00:00:00Z");
    const result = calculateRefill({ quantityPurchased: 30, dosagePerDay: 1, purchaseDate });
    expect(result.estimatedSupplyDays).toBe(30);
    expect(result.estimatedRefillDate.toISOString().slice(0, 10)).toBe("2026-08-31");
  });

  it("computes 30-day supply for qty=60, dosage=2/day", () => {
    const purchaseDate = new Date("2026-08-01T00:00:00Z");
    const result = calculateRefill({ quantityPurchased: 60, dosagePerDay: 2, purchaseDate });
    expect(result.estimatedSupplyDays).toBe(30);
  });

  it("rounds down partial days and enforces a minimum of 1 day", () => {
    const result = calculateRefill({
      quantityPurchased: 5,
      dosagePerDay: 3,
      purchaseDate: new Date("2026-01-01"),
    });
    expect(result.estimatedSupplyDays).toBe(1); // floor(5/3) = 1
  });

  it("throws for non-positive quantity or dosage", () => {
    expect(() =>
      calculateRefill({ quantityPurchased: 0, dosagePerDay: 1, purchaseDate: new Date() })
    ).toThrow();
    expect(() =>
      calculateRefill({ quantityPurchased: 10, dosagePerDay: 0, purchaseDate: new Date() })
    ).toThrow();
  });
});

describe("deriveRefillStatus", () => {
  it("returns OVERDUE when target date is in the past", () => {
    const now = new Date("2026-08-10");
    const target = new Date("2026-08-05");
    expect(deriveRefillStatus(target, now)).toBe("OVERDUE");
  });

  it("returns DUE when within 1 day", () => {
    const now = new Date("2026-08-10");
    const target = new Date("2026-08-11");
    expect(deriveRefillStatus(target, now)).toBe("DUE");
  });

  it("returns UPCOMING when more than a day out", () => {
    const now = new Date("2026-08-01");
    const target = new Date("2026-08-20");
    expect(deriveRefillStatus(target, now)).toBe("UPCOMING");
  });

  it("keeps terminal statuses (COMPLETED/CANCELLED) unchanged", () => {
    const now = new Date("2026-08-01");
    const target = new Date("2026-07-01"); // would otherwise be OVERDUE
    expect(deriveRefillStatus(target, now, "COMPLETED")).toBe("COMPLETED");
    expect(deriveRefillStatus(target, now, "CANCELLED")).toBe("CANCELLED");
  });
});

describe("reminderMilestoneForToday", () => {
  const target = new Date("2026-08-31T00:00:00Z");

  it("fires 7-day reminder exactly 7 days before target", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-08-24T09:00:00Z"))).toBe(
      "REFILL_7_DAYS"
    );
  });

  it("fires 4-day reminder exactly 4 days before target", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-08-27T00:00:00Z"))).toBe(
      "REFILL_4_DAYS"
    );
  });

  it("fires 1-day reminder exactly 1 day before target", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-08-30T00:00:00Z"))).toBe(
      "REFILL_1_DAY"
    );
  });

  it("fires REFILL_DUE on the target date", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-08-31T18:00:00Z"))).toBe(
      "REFILL_DUE"
    );
  });

  it("fires REFILL_OVERDUE after the target date", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-09-02T00:00:00Z"))).toBe(
      "REFILL_OVERDUE"
    );
  });

  it("returns null on non-milestone days (e.g. 5 days out)", () => {
    expect(reminderMilestoneForToday(target, new Date("2026-08-26T00:00:00Z"))).toBeNull();
  });
});
