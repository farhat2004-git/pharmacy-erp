import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["ADMIN", "PHARMACIST", "CASHIER", "INVENTORY_MANAGER", "CUSTOMER"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const medicineSchema = z.object({
  name: z.string().min(1),
  genericName: z.string().optional(),
  brandName: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  manufacturer: z.string().optional(),
  description: z.string().optional(),
  dosageForm: z.string().optional(),
  strength: z.string().optional(),
  unit: z.string().optional(),
  barcode: z.string().optional(),
  prescriptionRequired: z.boolean().optional(),
  reorderLevel: z.number().int().min(0).optional(),
});

export const supplierSchema = z.object({
  name: z.string().min(1),
  companyName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  taxNumber: z.string().optional(),
  paymentTerms: z.string().optional(),
});

export const customerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  notes: z.string().optional(),
});

export const purchaseItemSchema = z.object({
  medicineId: z.string().uuid(),
  batchNumber: z.string().min(1),
  manufacturingDate: z.string().optional(),
  expiryDate: z.string(),
  purchasePrice: z.number().nonnegative(),
  sellingPrice: z.number().nonnegative(),
  quantity: z.number().int().positive(),
  discount: z.number().nonnegative().optional(),
  tax: z.number().nonnegative().optional(),
});

export const createPurchaseSchema = z.object({
  supplierId: z.string().uuid(),
  items: z.array(purchaseItemSchema).min(1),
  discount: z.number().nonnegative().optional(),
  tax: z.number().nonnegative().optional(),
});

export const saleItemSchema = z.object({
  medicineId: z.string().uuid(),
  quantity: z.number().int().positive(),
  discount: z.number().nonnegative().optional(),
  tax: z.number().nonnegative().optional(),
  dosagePerDay: z.number().positive().optional(),
  frequencyLabel: z.string().optional(),
});

export const createSaleSchema = z.object({
  customerId: z.string().uuid().optional(),
  prescriptionId: z.string().uuid().optional(),
  items: z.array(saleItemSchema).min(1),
  discount: z.number().nonnegative().optional(),
  tax: z.number().nonnegative().optional(),
  paymentMethod: z.enum(["CASH", "CARD", "UPI", "OTHER"]),
});

export const refillUpdateSchema = z.object({
  status: z.enum(["UPCOMING", "DUE", "OVERDUE", "COMPLETED", "CANCELLED"]).optional(),
  manualOverrideDate: z.string().optional(),
  reminderChannels: z.array(z.enum(["IN_APP", "WHATSAPP", "EMAIL"])).optional(),
});

export const categorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});
