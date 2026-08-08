import { prisma } from "../lib/prisma.js";
import { classifyExpiry } from "@pharmacy-erp/shared";
import type { StockMovementType } from "@pharmacy-erp/shared";

/** Loosely-typed transaction client (avoids depending on generated Prisma.TransactionClient type). */
type TxClient = typeof prisma;

export async function recordStockMovement(
  tx: TxClient,
  params: {
    medicineId: string;
    batchId?: string | null;
    type: StockMovementType;
    quantity: number;
    reason?: string;
    reference?: string;
    userId?: string | null;
  }
) {
  return tx.stockMovement.create({
    data: {
      medicineId: params.medicineId,
      batchId: params.batchId ?? null,
      type: params.type,
      quantity: params.quantity,
      reason: params.reason,
      reference: params.reference,
      userId: params.userId ?? null,
    },
  });
}

export async function getLowStockMedicines() {
  const medicines = await prisma.medicine.findMany({
    where: { isActive: true },
    include: { batches: true },
  });

  return medicines
    .map((m: any) => {
      const totalStock = m.batches
        .filter((b: any) => b.expiryDate > new Date())
        .reduce((sum: number, b: any) => sum + b.remainingQuantity, 0);
      return { ...m, totalStock };
    })
    .filter((m: any) => m.totalStock <= m.reorderLevel);
}

export async function getExpiryReport() {
  const batches = await prisma.medicineBatch.findMany({
    where: { remainingQuantity: { gt: 0 } },
    include: { medicine: true, supplier: true },
    orderBy: { expiryDate: "asc" },
  });

  const buckets = { EXPIRED: [] as any[], CRITICAL: [] as any[], WARNING: [] as any[], SAFE: [] as any[] };
  for (const batch of batches) {
    const bucket = classifyExpiry(batch.expiryDate);
    buckets[bucket].push(batch);
  }
  return buckets;
}
