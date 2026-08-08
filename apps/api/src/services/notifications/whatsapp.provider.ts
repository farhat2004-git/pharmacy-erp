import type { NotificationProvider, SendResult } from "./provider.types.js";

/**
 * Real WhatsApp Business Cloud API provider. Talks to
 * https://graph.facebook.com/v20.0/{PHONE_NUMBER_ID}/messages
 *
 * Requires WHATSAPP_ENABLED=true, WHATSAPP_PHONE_NUMBER_ID, and
 * WHATSAPP_ACCESS_TOKEN. If these aren't set, use MockWhatsAppProvider
 * instead (see getWhatsAppProvider() below) so the app keeps working.
 */
export class WhatsAppCloudApiProvider implements NotificationProvider {
  constructor(
    private phoneNumberId: string,
    private accessToken: string
  ) {}

  async send(to: string, title: string, message: string): Promise<SendResult> {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${this.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: `${title}\n\n${message}` },
          }),
        }
      );

      const json = (await res.json()) as any;
      if (!res.ok) {
        return { success: false, error: json?.error?.message ?? `HTTP ${res.status}` };
      }
      return { success: true, providerMessageId: json?.messages?.[0]?.id };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }
}

/**
 * Local development / demo fallback. Logs the message and always
 * "succeeds" so the rest of the notification pipeline (status tracking,
 * duplicate prevention, retries) can be exercised without real credentials.
 */
export class MockWhatsAppProvider implements NotificationProvider {
  async send(to: string, title: string, message: string): Promise<SendResult> {
    console.log(`[MOCK WHATSAPP] -> ${to} | ${title} | ${message}`);
    return { success: true, providerMessageId: `mock-wa-${Date.now()}` };
  }
}

export function getWhatsAppProvider(): NotificationProvider {
  const enabled = process.env.WHATSAPP_ENABLED === "true";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (enabled && phoneNumberId && accessToken) {
    return new WhatsAppCloudApiProvider(phoneNumberId, accessToken);
  }
  return new MockWhatsAppProvider();
}
