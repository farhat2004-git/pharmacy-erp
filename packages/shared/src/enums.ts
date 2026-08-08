export const Role = {
  ADMIN: "ADMIN",
  PHARMACIST: "PHARMACIST",
  CASHIER: "CASHIER",
  INVENTORY_MANAGER: "INVENTORY_MANAGER",
  CUSTOMER: "CUSTOMER",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const StockMovementType = {
  PURCHASE: "PURCHASE",
  SALE: "SALE",
  RETURN: "RETURN",
  ADJUSTMENT: "ADJUSTMENT",
  EXPIRED: "EXPIRED",
  DAMAGED: "DAMAGED",
  TRANSFER: "TRANSFER",
} as const;
export type StockMovementType = (typeof StockMovementType)[keyof typeof StockMovementType];

export const RefillStatus = {
  UPCOMING: "UPCOMING",
  DUE: "DUE",
  OVERDUE: "OVERDUE",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;
export type RefillStatus = (typeof RefillStatus)[keyof typeof RefillStatus];

export const NotificationChannel = {
  IN_APP: "IN_APP",
  WHATSAPP: "WHATSAPP",
  EMAIL: "EMAIL",
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const NotificationStatus = {
  PENDING: "PENDING",
  SENT: "SENT",
  FAILED: "FAILED",
  READ: "READ",
} as const;
export type NotificationStatus = (typeof NotificationStatus)[keyof typeof NotificationStatus];

export const NotificationType = {
  REFILL_7_DAYS: "REFILL_7_DAYS",
  REFILL_4_DAYS: "REFILL_4_DAYS",
  REFILL_1_DAY: "REFILL_1_DAY",
  REFILL_DUE: "REFILL_DUE",
  REFILL_OVERDUE: "REFILL_OVERDUE",
  LOW_STOCK: "LOW_STOCK",
  SYSTEM: "SYSTEM",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const PaymentMethod = {
  CASH: "CASH",
  CARD: "CARD",
  UPI: "UPI",
  OTHER: "OTHER",
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
  PAID: "PAID",
  PARTIAL: "PARTIAL",
  UNPAID: "UNPAID",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

// Permission matrix: which roles can perform which actions on which resources.
export const PERMISSIONS: Record<Role, string[]> = {
  ADMIN: ["*"],
  PHARMACIST: [
    "medicines:read", "medicines:write",
    "inventory:read", "inventory:write",
    "customers:read", "customers:write",
    "prescriptions:read", "prescriptions:write",
    "sales:read", "sales:write",
    "refills:read", "refills:write",
    "reports:read",
    "notifications:read",
    "suppliers:read",
    "purchases:read",
  ],
  CASHIER: [
    "sales:read", "sales:write",
    "customers:read", "customers:write",
    "invoices:read",
    "medicines:read",
    "notifications:read",
  ],
  INVENTORY_MANAGER: [
    "medicines:read", "medicines:write",
    "inventory:read", "inventory:write",
    "suppliers:read", "suppliers:write",
    "purchases:read", "purchases:write",
    "reports:read",
    "notifications:read",
  ],
  CUSTOMER: [
    "profile:read",
    "purchases:read:own",
    "prescriptions:read:own",
    "refills:read:own",
    "notifications:read:own",
  ],
};

export function hasPermission(role: Role, permission: string): boolean {
  const perms = PERMISSIONS[role] ?? [];
  return perms.includes("*") || perms.includes(permission);
}
