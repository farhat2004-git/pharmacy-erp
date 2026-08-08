export interface SendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface NotificationProvider {
  send(to: string, title: string, message: string): Promise<SendResult>;
}
