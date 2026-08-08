-- Pharmacy ERP initial schema
-- Mirrors apps/api/prisma/schema.prisma exactly.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "Role" AS ENUM ('ADMIN','PHARMACIST','CASHIER','INVENTORY_MANAGER','CUSTOMER');
CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE','SALE','RETURN','ADJUSTMENT','EXPIRED','DAMAGED','TRANSFER');
CREATE TYPE "RefillStatus" AS ENUM ('UPCOMING','DUE','OVERDUE','COMPLETED','CANCELLED');
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP','WHATSAPP','EMAIL');
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING','SENT','FAILED','READ');
CREATE TYPE "NotificationType" AS ENUM ('REFILL_7_DAYS','REFILL_4_DAYS','REFILL_1_DAY','REFILL_DUE','REFILL_OVERDUE','LOW_STOCK','SYSTEM');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH','CARD','UPI','OTHER');
CREATE TYPE "PaymentStatus" AS ENUM ('PAID','PARTIAL','UNPAID');
CREATE TYPE "SupplierStatus" AS ENUM ('ACTIVE','INACTIVE');

CREATE TABLE "users" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "phone" TEXT,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'CASHIER',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "refresh_tokens" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "token" TEXT NOT NULL UNIQUE,
  "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "expiresAt" TIMESTAMP NOT NULL,
  "revoked" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "categories" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "medicines" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "genericName" TEXT,
  "brandName" TEXT,
  "categoryId" TEXT REFERENCES "categories"("id"),
  "manufacturer" TEXT,
  "description" TEXT,
  "dosageForm" TEXT,
  "strength" TEXT,
  "unit" TEXT,
  "barcode" TEXT UNIQUE,
  "prescriptionRequired" BOOLEAN NOT NULL DEFAULT false,
  "reorderLevel" INTEGER NOT NULL DEFAULT 10,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "medicines_name_idx" ON "medicines"("name");

CREATE TABLE "suppliers" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "name" TEXT NOT NULL,
  "companyName" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "taxNumber" TEXT,
  "paymentTerms" TEXT,
  "status" "SupplierStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "medicine_batches" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "batchNumber" TEXT NOT NULL,
  "manufacturingDate" TIMESTAMP,
  "expiryDate" TIMESTAMP NOT NULL,
  "purchasePrice" DECIMAL(10,2) NOT NULL,
  "sellingPrice" DECIMAL(10,2) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "remainingQuantity" INTEGER NOT NULL,
  "supplierId" TEXT REFERENCES "suppliers"("id"),
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "medicine_batches_medicineId_idx" ON "medicine_batches"("medicineId");
CREATE INDEX "medicine_batches_expiryDate_idx" ON "medicine_batches"("expiryDate");

CREATE TABLE "customers" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT UNIQUE REFERENCES "users"("id"),
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL UNIQUE,
  "email" TEXT,
  "dateOfBirth" TIMESTAMP,
  "address" TEXT,
  "emergencyContact" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "prescriptions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "customerId" TEXT NOT NULL REFERENCES "customers"("id"),
  "doctorName" TEXT,
  "prescriptionNumber" TEXT NOT NULL UNIQUE,
  "prescriptionDate" TIMESTAMP NOT NULL,
  "notes" TEXT,
  "documentUrl" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "prescription_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "prescriptionId" TEXT NOT NULL REFERENCES "prescriptions"("id") ON DELETE CASCADE,
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "dosage" TEXT NOT NULL,
  "frequency" TEXT NOT NULL,
  "duration" TEXT NOT NULL
);

CREATE TABLE "purchases" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "purchaseNumber" TEXT NOT NULL UNIQUE,
  "supplierId" TEXT NOT NULL REFERENCES "suppliers"("id"),
  "purchaseDate" TIMESTAMP NOT NULL DEFAULT now(),
  "subtotal" DECIMAL(12,2) NOT NULL,
  "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "tax" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12,2) NOT NULL,
  "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
  "createdById" TEXT NOT NULL REFERENCES "users"("id"),
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "purchase_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "purchaseId" TEXT NOT NULL REFERENCES "purchases"("id") ON DELETE CASCADE,
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "batchId" TEXT REFERENCES "medicine_batches"("id"),
  "quantity" INTEGER NOT NULL,
  "unitPrice" DECIMAL(10,2) NOT NULL,
  "discount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "tax" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12,2) NOT NULL
);

CREATE TABLE "sales" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "invoiceNumber" TEXT NOT NULL UNIQUE,
  "customerId" TEXT REFERENCES "customers"("id"),
  "prescriptionId" TEXT REFERENCES "prescriptions"("id"),
  "saleDate" TIMESTAMP NOT NULL DEFAULT now(),
  "subtotal" DECIMAL(12,2) NOT NULL,
  "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "tax" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12,2) NOT NULL,
  "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'CASH',
  "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PAID',
  "cashierId" TEXT NOT NULL REFERENCES "users"("id"),
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE "sale_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "saleId" TEXT NOT NULL REFERENCES "sales"("id") ON DELETE CASCADE,
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "batchId" TEXT NOT NULL REFERENCES "medicine_batches"("id"),
  "quantity" INTEGER NOT NULL,
  "unitPrice" DECIMAL(10,2) NOT NULL,
  "discount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "tax" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12,2) NOT NULL
);

CREATE TABLE "refills" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "customerId" TEXT NOT NULL REFERENCES "customers"("id"),
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "saleId" TEXT REFERENCES "sales"("id"),
  "purchaseDate" TIMESTAMP NOT NULL,
  "quantityPurchased" INTEGER NOT NULL,
  "dosagePerDay" DOUBLE PRECISION NOT NULL,
  "frequencyLabel" TEXT,
  "estimatedSupplyDays" INTEGER NOT NULL,
  "estimatedRefillDate" TIMESTAMP NOT NULL,
  "manualOverrideDate" TIMESTAMP,
  "status" "RefillStatus" NOT NULL DEFAULT 'UPCOMING',
  "reminderChannels" TEXT[] NOT NULL DEFAULT ARRAY['IN_APP'],
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "refills_estimatedRefillDate_idx" ON "refills"("estimatedRefillDate");
CREATE INDEX "refills_status_idx" ON "refills"("status");

CREATE TABLE "notifications" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "customerId" TEXT NOT NULL REFERENCES "customers"("id"),
  "refillId" TEXT REFERENCES "refills"("id"),
  "type" "NotificationType" NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "channel" "NotificationChannel" NOT NULL,
  "scheduledAt" TIMESTAMP NOT NULL DEFAULT now(),
  "sentAt" TIMESTAMP,
  "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
  "error" TEXT,
  "readAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "notifications_customerId_status_idx" ON "notifications"("customerId","status");
CREATE INDEX "notifications_refillId_type_channel_idx" ON "notifications"("refillId","type","channel");

CREATE TABLE "stock_movements" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "medicineId" TEXT NOT NULL REFERENCES "medicines"("id"),
  "batchId" TEXT REFERENCES "medicine_batches"("id"),
  "type" "StockMovementType" NOT NULL,
  "quantity" INTEGER NOT NULL,
  "reason" TEXT,
  "reference" TEXT,
  "userId" TEXT REFERENCES "users"("id"),
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "stock_movements_medicineId_idx" ON "stock_movements"("medicineId");

CREATE TABLE "audit_logs" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT REFERENCES "users"("id"),
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT,
  "oldValue" JSONB,
  "newValue" JSONB,
  "ipAddress" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX "audit_logs_entity_entityId_idx" ON "audit_logs"("entity","entityId");

CREATE TABLE "settings" (
  "key" TEXT PRIMARY KEY,
  "value" JSONB NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
);
