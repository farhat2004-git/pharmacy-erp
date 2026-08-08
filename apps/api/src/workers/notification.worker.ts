import "dotenv/config";
import { prisma } from "../lib/prisma.js";
import { dispatchRefillNotification } from "../services/notification.service.js";
import { reminderMilestoneForToday } from "@pharmacy-erp/shared";

/**
 * Scans all non-terminal refills and, for each one, checks whether today
 * matches a reminder milestone (7/4/1 days out, due, or overdue). If so,
 * dispatches the notification across the refill's configured channels.
 * Duplicate sends are prevented inside dispatchRefillNotification via a
 * refillId+type+channel uniqueness check.
 *
 * In production this is intended to run on a schedule (BullMQ repeatable
 * job / cron). It's also safely callable directly for tests or an
 * on-demand admin "run now" action.
 */
export async function runRefillReminderSweep(now: Date = new Date()) {
  const refills = await prisma.refill.findMany({
    where: { status: { notIn: ["COMPLETED", "CANCELLED"] } },
  });

  let dispatched = 0;

  for (const refill of refills) {
    const targetDate = refill.manualOverrideDate ?? refill.estimatedRefillDate;
    const milestone = reminderMilestoneForToday(targetDate, now);
    if (!milestone) continue;

    await dispatchRefillNotification({ refillId: refill.id, type: milestone });
    dispatched++;

    // Keep refill.status roughly in sync with the milestone reached.
    const newStatus =
      milestone === "REFILL_OVERDUE" ? "OVERDUE" : milestone === "REFILL_DUE" ? "DUE" : "UPCOMING";
    await prisma.refill.update({ where: { id: refill.id }, data: { status: newStatus } });
  }

  return { scanned: refills.length, dispatched };
}

// Try to run this on a BullMQ repeatable schedule if Redis is reachable;
// otherwise fall back to a simple in-process interval so the feature still
// works in local/dev environments without Redis.
async function startScheduler() {
  const REDIS_URL = process.env.REDIS_URL;

  if (REDIS_URL) {
    try {
      const { Queue, Worker } = await import("bullmq");
      const connection = { url: REDIS_URL } as any;
      const queueName = "refill-reminders";

      const queue = new Queue(queueName, { connection });
      new Worker(
        queueName,
        async () => {
          const result = await runRefillReminderSweep();
          console.log(`[notification-worker] sweep complete`, result);
        },
        { connection }
      );

      await queue.add(
        "daily-sweep",
        {},
        { repeat: { pattern: "0 8 * * *" }, removeOnComplete: true, removeOnFail: true }
      );

      console.log("[notification-worker] scheduled via BullMQ (daily 08:00)");
      return;
    } catch (err) {
      console.warn("[notification-worker] BullMQ/Redis unavailable, falling back to interval", err);
    }
  }

  console.log("[notification-worker] running with in-process interval fallback (every 6h)");
  setInterval(
    () => {
      runRefillReminderSweep().then((r) => console.log("[notification-worker] sweep", r));
    },
    6 * 60 * 60 * 1000
  );
}

// Only auto-start when this file is executed directly (not on import in tests).
if (process.argv[1]?.endsWith("notification.worker.ts") || process.argv[1]?.endsWith("notification.worker.js")) {
  startScheduler();
  runRefillReminderSweep().then((r) => console.log("[notification-worker] initial sweep", r));
}
