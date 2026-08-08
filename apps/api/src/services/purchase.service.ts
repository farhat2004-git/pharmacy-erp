import { prisma } from "../lib/prisma.js";
import { ValidationError } from "../lib/errors.js";
import { recordStockMovement } from "./inventory.service.js";

export interface PurchaseItemInput {
  medicineId: string;
  batchNumber: string;
  manufacturingDate?: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  discount?: number;
  tax?: number;
}

export interface CreatePurchaseInput {
  supplierId: string;
  items: PurchaseItemInput[];
  discount?: number;
  tax?: number;
  createdById: string;
}

function generatePurchaseNumber() {
  const ts = Date.now().toString(36).toUpperCase();
  return `PO-${ts}`;
}

export async function createPurchase(input: CreatePurchaseInput) {
  if (!input.items.length) {
    throw new ValidationError("Purchase must contain at least one item");
  }

  return prisma.$transaction(async (tx: any) => {
    let subtotal = 0;
    const purchaseItemsData: any[] = [];
    const createdBatchIds: { medicineId: string; batchId: string; quantity: number }[] = [];

    for (const item of input.items) {
      const lineDiscount = item.discount ?? 0;
      const lineTax = item.tax ?? 0;
      const lineTotal = item.quantity * item.purchasePrice - lineDiscount + lineTax;
      subtotal += lineTotal;

      const batch = await tx.medicineBatch.create({
        data: {
          medicineId: item.medicineId,
          batchNumber: item.batchNumber,
          manufacturingDate: item.manufacturingDate ? new Date(item.manufacturingDate) : null,
          expiryDate: new Date(item.expiryDate),
          purchasePrice: item.purchasePrice,
          sellingPrice: item.sellingPrice,
          quantity: item.quantity,
          remainingQuantity: item.quantity,
          supplierId: input.supplierId,
        },
      });

      purchaseItemsData.push({
        medicineId: item.medicineId,
        batchId: batch.id,
        quantity: item.quantity,
        unitPrice: item.purchasePrice,
        discount: lineDiscount,
        tax: lineTax,
        total: lineTotal,
      });

      createdBatchIds.push({ medicineId: item.medicineId, batchId: batch.id, quantity: item.quantity });
    }

    const discount = input.discount ?? 0;
    const tax = input.tax ?? 0;
    const total = subtotal - discount + tax;

    const purchase = await tx.purchase.create({
      data: {
        purchaseNumber: generatePurchaseNumber(),
        supplierId: input.supplierId,
        subtotal,
        discount,
        tax,
        total,
        paymentStatus: "UNPAID",
        createdById: input.createdById,
        items: { create: purchaseItemsData },
      },
      include: { items: true },
    });

    for (const b of createdBatchIds) {
      await recordStockMovement(tx, {
        medicineId: b.medicineId,
        batchId: b.batchId,
        type: "PURCHASE",
        quantity: b.quantity,
        reference: purchase.purchaseNumber,
        userId: input.createdById,
      });
    }

    return purchase;
  });
}
