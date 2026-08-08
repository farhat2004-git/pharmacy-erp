/**
 * Core refill-prediction logic. Kept dependency-free and pure so it can be
 * unit tested in isolation and reused by both the API and any worker.
 */

export interface RefillCalcInput {
  quantityPurchased: number;
  dosagePerDay: number; // units consumed per day, e.g. 1 tablet/day, 2/day
  purchaseDate: Date;
}

export interface RefillCalcResult {
  estimatedSupplyDays: number;
  estimatedRefillDate: Date;
}

/**
 * estimatedSupplyDays = quantityPurchased / dosagePerDay (rounded down, min 1)
 * estimatedRefillDate = purchaseDate + estimatedSupplyDays
 */
export function calculateRefill(input: RefillCalcInput): RefillCalcResult {
  const { quantityPurchased, dosagePerDay, purchaseDate } = input;

  if (quantityPurchased <= 0) {
    throw new Error("quantityPurchased must be greater than 0");
  }
  if (dosagePerDay <= 0) {
    throw new Error("dosagePerDay must be greater than 0");
  }

  const estimatedSupplyDays = Math.max(1, Math.floor(quantityPurchased / dosagePerDay));

  const estimatedRefillDate = new Date(purchaseDate);
  estimatedRefillDate.setDate(estimatedRefillDate.getDate() + estimatedSupplyDays);

  return { estimatedSupplyDays, estimatedRefillDate };
}

export type RefillStatusValue = "UPCOMING" | "DUE" | "OVERDUE" | "COMPLETED" | "CANCELLED";

/**
 * Derives a refill's live status from its estimated date, relative to "now".
 * DUE = within 2 days of the target date (either side), OVERDUE = past it,
 * UPCOMING = more than 2 days out. COMPLETED/CANCELLED are terminal and
 * never derived here (they're set explicitly by the pharmacist/system).
 */
export function deriveRefillStatus(
  estimatedRefillDate: Date,
  now: Date = new Date(),
  currentStatus?: RefillStatusValue
): RefillStatusValue {
  if (currentStatus === "COMPLETED" || currentStatus === "CANCELLED") {
    return currentStatus;
  }
  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.floor((estimatedRefillDate.getTime() - now.getTime()) / msPerDay);

  if (diffDays < 0) return "OVERDUE";
  if (diffDays <= 1) return "DUE";
  return "UPCOMING";
}

/**
 * Given "now" and the target refill date, determine which reminder
 * milestone (if any) applies today. Used by the notification worker to
 * decide whether to fire the 7/4/1-day reminder for a given refill.
 */
export function reminderMilestoneForToday(
  estimatedRefillDate: Date,
  now: Date = new Date()
): "REFILL_7_DAYS" | "REFILL_4_DAYS" | "REFILL_1_DAY" | "REFILL_DUE" | "REFILL_OVERDUE" | null {
  const msPerDay = 1000 * 60 * 60 * 24;
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round(
    (startOfDay(estimatedRefillDate).getTime() - startOfDay(now).getTime()) / msPerDay
  );

  if (diffDays === 7) return "REFILL_7_DAYS";
  if (diffDays === 4) return "REFILL_4_DAYS";
  if (diffDays === 1) return "REFILL_1_DAY";
  if (diffDays === 0) return "REFILL_DUE";
  if (diffDays < 0) return "REFILL_OVERDUE";
  return null;
}
