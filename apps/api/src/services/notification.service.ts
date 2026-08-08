import { prisma } from "../lib/prisma.js";
import { getWhatsAppProvider } from "./notifications/whatsapp.provider.js";
import { getEmailProvider } from "./notifications/email.provider.js";
import type { NotificationChannel, NotificationType } from "@pharmacy-erp/shared";

const MESSAGES: Record<NotificationType, (medicineName: string) => { title: string; body: string }> = {
  REFILL_7_DAYS: (m) => ({
    title: "Refill reminder",
    body: `Your ${m} refill is due in 7 days.`,
  }),
  REFILL_4_DAYS: (m) => ({
    title: "Refill reminder",
    body: `Your ${m} refill is due in 4 days.`,
  }),
  REFILL_1_DAY: (m) => ({
    title: "Refill reminder",
    body: `Your ${m} refill is due tomorrow.`,
  }),
  REFILL_DUE: (m) => ({
    title: "Refill due today",
    body: `Your ${m} refill is due today. Please visit the pharmacy to restock.`,
  }),
  REFILL_OVERDUE: (m) => ({
    title: "Refill overdue",
    body: `Your ${m} refill is overdue. Please restock as soon as possible.`,
  }),
  LOW_STOCK: (m) => ({ title: "Low stock", body: `${m} is running low on stock.` }),
  SYSTEM: (m) => ({ title: "Notification", body: m }),
};

/**
 * Sends (or, for IN_APP, simply records) a refill reminder for a given
 * refill + milestone, across all channels configured on that refill.
 * Idempotent: will not create a duplicate notification for the same
 * refill + type + channel combination.
 */
export async function dispatchRefillNotification(params: {
  refillId: string;
  type: NotificationType;
}) {
  const refill = await prisma.refill.findUniqueOrThrow({
    where: { id: params.refillId },
    include: { customer: true, medicine: true },
  });

  const channels = (refill.reminderChannels.length
    ? refill.reminderChannels
    : ["IN_APP"]) as NotificationChannel[];

  const results = [];

  for (const channel of channels) {
    // Duplicate prevention: one notification per refill+type+channel.
    const existing = await prisma.notification.findFirst({
      where: { refillId: refill.id, type: params.type, channel },
    });
    if (existing) {
      results.push({ channel, skipped: true });
      continue;
    }

    const { title, body } = MESSAGES[params.type](refill.medicine.name);

    const notification = await prisma.notification.create({
      data: {
        customerId: refill.customerId,
        refillId: refill.id,
        type: params.type,
        title,
        message: body,
        channel,
        status: "PENDING",
      },
    });

    if (channel === "IN_APP") {
      // In-app notifications are "sent" the moment they're created.
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: "SENT", sentAt: new Date() },
      });
      results.push({ channel, skipped: false, success: true });
      continue;
    }

    const to =
      channel === "WHATSAPP" ? refill.customer.phone : (refill.customer.email ?? "");

    if (!to) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: "FAILED", error: "No contact info for channel" },
      });
      results.push({ channel, skipped: false, success: false, error: "No contact info" });
      continue;
    }

    const provider = channel === "WHATSAPP" ? getWhatsAppProvider() : getEmailProvider();
    const sendResult = await provider.send(to, title, body);

    await prisma.notification.update({
      where: { id: notification.id },
      data: sendResult.success
        ? { status: "SENT", sentAt: new Date() }
        : { status: "FAILED", error: sendResult.error },
    });

    results.push({ channel, skipped: false, success: sendResult.success });
  }

  return results;
}
