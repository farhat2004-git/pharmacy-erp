import nodemailer from "nodemailer";
import type { NotificationProvider, SendResult } from "./provider.types.js";

export class SmtpEmailProvider implements NotificationProvider {
  private transporter: nodemailer.Transporter;
  private from: string;

  constructor(host: string, port: number, user: string, password: string, from: string) {
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
    });
    this.from = from;
  }

  async send(to: string, title: string, message: string): Promise<SendResult> {
    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to,
        subject: title,
        text: message,
      });
      return { success: true, providerMessageId: info.messageId };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }
}

/** Development/demo fallback - logs instead of sending real email. */
export class MockEmailProvider implements NotificationProvider {
  async send(to: string, title: string, message: string): Promise<SendResult> {
    console.log(`[MOCK EMAIL] -> ${to} | Subject: ${title} | ${message}`);
    return { success: true, providerMessageId: `mock-email-${Date.now()}` };
  }
}

export function getEmailProvider(): NotificationProvider {
  const enabled = process.env.EMAIL_ENABLED === "true";
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM ?? "Pharmacy ERP <no-reply@pharmacy-erp.local>";

  if (enabled && host && user && password) {
    return new SmtpEmailProvider(host, port, user, password, from);
  }
  return new MockEmailProvider();
}
