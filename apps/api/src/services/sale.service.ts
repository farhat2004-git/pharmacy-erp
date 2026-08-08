import { prisma } from "../lib/prisma.js";
import { allocateFefo, InsufficientStockError, calculateRefill } from "@pharmacy-erp/shared";
import { InsufficientStockAppError, ValidationError } from "../lib/errors.js";
import { recordStockMovement } from "./inventory.service.js";
import type { PaymentMethod } from "@pharmacy-erp/shared";

export interface SaleItemInput {
  medicineId: string;
  quantity: number;
  discount?: number;
  tax?: number;
  /** Optional: dosage/day so a refill record can be generated for this item. */
  dosagePerDay?: number;
  frequencyLabel?: string;
}

export interface CreateSaleInput {
  customerId?: string;
  prescriptionId?: string;
  items: SaleItemInput[];
  discount?: number;
  tax?: number;
  paymentMethod: PaymentMethod;
  cashierId: string;
}

function generateInvoiceNumber() {
  const ts = Date.now().toString(36).toUpperCase();
  return `INV-${ts}`;
}

export async function createSale(input: CreateSaleInput) {
  if (!input.items.length) {
    throw new ValidationError("Sale must contain at least one item");
  }

  return prisma.$transaction(async (tx: any) => {
    let subtotal = 0;
    const saleItemsData: any[] = [];
    const refillDrafts: {
      medicineId: string;
      quantity: number;
      dosagePerDay?: number;
      frequencyLabel?: string;
    }[] = [];

    for (const item of input.items) {
      const medicine = await tx.medicine.findUniqueOrThrow({ where: { id: item.medicineId } });

      if (medicine.prescriptionRequired && !input.prescriptionId) {
        throw new ValidationError(
          `${medicine.name} requires a valid prescription to purchase`
        );
      }

      const batches = await tx.medicineBatch.findMany({
        where: { medicineId: item.medicineId, remainingQuantity: { gt: 0 } },
      });

      let allocations;
      try {
        allocations = allocateFefo(
          batches.map((b: any) => ({
            id: b.id,
            expiryDate: b.expiryDate,
            remainingQuantity: b.remainingQuantity,
          })),
          item.quantity
        );
      } catch (err) {
        if (err instanceof InsufficientStockError) {
          throw new InsufficientStockAppError(
            `Insufficient stock for ${medicine.name}: ${err.message}`
          );
        }
        throw err;
      }

      for (const alloc of allocations) {
        const batch = batches.find((b: any) => b.id === alloc.batchId)!;
        const unitPrice = Number(batch.sellingPrice);
        const lineDiscount = item.discount ?? 0;
        const lineTax = item.tax ?? 0;
        const lineTotal = alloc.quantity * unitPrice - lineDiscount + lineTax;
        subtotal += lineTotal;

        saleItemsData.push({
          medicineId: item.medicineId,
          batchId: batch.id,
          quantity: alloc.quantity,
          unitPrice,
          discount: lineDiscount,
          tax: lineTax,
          total: lineTotal,
        });

        await tx.medicineBatch.update({
          where: { id: batch.id },
          data: { remainingQuantity: { decrement: alloc.quantity } },
        });
      }

      refillDrafts.push({
        medicineId: item.medicineId,
        quantity: item.quantity,
        dosagePerDay: item.dosagePerDay,
        frequencyLabel: item.frequencyLabel,
      });
    }

    const discount = input.discount ?? 0;
    const tax = input.tax ?? 0;
    const total = subtotal - discount + tax;

    const sale = await tx.sale.create({
      data: {
        invoiceNumber: generateInvoiceNumber(),
        customerId: input.customerId,
        prescriptionId: input.prescriptionId,
        subtotal,
        discount,
        tax,
        total,
        paymentMethod: input.paymentMethod,
        paymentStatus: "PAID",
        cashierId: input.cashierId,
        items: { create: saleItemsData },
      },
      include: { items: true },
    });

    for (const saleItem of sale.items) {
      await recordStockMovement(tx, {
        medicineId: saleItem.medicineId,
        batchId: saleItem.batchId,
        type: "SALE",
        quantity: -saleItem.quantity,
        reference: sale.invoiceNumber,
        userId: input.cashierId,
      });
    }

    // Generate refill records for customer purchases where dosage info given.
    if (input.customerId) {
      for (const draft of refillDrafts) {
        if (!draft.dosagePerDay) continue;
        const { estimatedSupplyDays, estimatedRefillDate } = calculateRefill({
          quantityPurchased: draft.quantity,
          dosagePerDay: draft.dosagePerDay,
          purchaseDate: sale.saleDate,
        });

        await tx.refill.create({
          data: {
            customerId: input.customerId,
            medicineId: draft.medicineId,
            saleId: sale.id,
            purchaseDate: sale.saleDate,
            quantityPurchased: draft.quantity,
            dosagePerDay: draft.dosagePerDay,
            frequencyLabel: draft.frequencyLabel,
            estimatedSupplyDays,
            estimatedRefillDate,
            status: "UPCOMING",
          },
        });
      }
    }

    return sale;
  });
}
