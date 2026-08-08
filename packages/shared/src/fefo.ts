/**
 * First-Expiry-First-Out batch allocation. Pure function so it's trivially
 * unit-testable without a database.
 */

export interface AllocatableBatch {
  id: string;
  expiryDate: Date;
  remainingQuantity: number;
}

export interface BatchAllocation {
  batchId: string;
  quantity: number;
}

export class InsufficientStockError extends Error {
  constructor(requested: number, available: number) {
    super(`Insufficient stock: requested ${requested}, available ${available}`);
    this.name = "InsufficientStockError";
  }
}

/**
 * Allocates `quantity` units across batches using FEFO (earliest expiry
 * first). Expired batches (expiryDate < now) are excluded entirely -
 * expired stock can never be sold.
 */
export function allocateFefo(
  batches: AllocatableBatch[],
  quantity: number,
  now: Date = new Date()
): BatchAllocation[] {
  if (quantity <= 0) throw new Error("quantity must be greater than 0");

  const usable = batches
    .filter((b) => b.expiryDate.getTime() > now.getTime() && b.remainingQuantity > 0)
    .sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime());

  const totalAvailable = usable.reduce((sum, b) => sum + b.remainingQuantity, 0);
  if (totalAvailable < quantity) {
    throw new InsufficientStockError(quantity, totalAvailable);
  }

  const allocations: BatchAllocation[] = [];
  let remaining = quantity;

  for (const batch of usable) {
    if (remaining <= 0) break;
    const take = Math.min(batch.remainingQuantity, remaining);
    allocations.push({ batchId: batch.id, quantity: take });
    remaining -= take;
  }

  return allocations;
}

export type ExpiryBucket = "EXPIRED" | "CRITICAL" | "WARNING" | "SAFE";

/** EXPIRED = past; CRITICAL <= 30d; WARNING <= 90d; SAFE > 90d */
export function classifyExpiry(expiryDate: Date, now: Date = new Date()): ExpiryBucket {
  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.floor((expiryDate.getTime() - now.getTime()) / msPerDay);
  if (diffDays < 0) return "EXPIRED";
  if (diffDays <= 30) return "CRITICAL";
  if (diffDays <= 90) return "WARNING";
  return "SAFE";
}
