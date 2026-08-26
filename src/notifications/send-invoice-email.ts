import type { CreateEmailOptions, CreateEmailResponse } from "resend";

export interface InvoiceEmailClient {
  emails: {
    send(payload: CreateEmailOptions): Promise<CreateEmailResponse>;
  };
}

export async function sendInvoiceEmail(client: InvoiceEmailClient, recipient: string) {
  const response = await client.emails.send({
    from: "Beacon Metrics <billing@example.invalid>",
    subject: "Your Beacon Metrics invoice is ready",
    text: "Open the dashboard to review your latest invoice.",
    to: recipient,
  });

  if (response.error) {
    throw new Error("Invoice email request was not accepted.");
  }

  return {
    deliveryClaimed: false as const,
    providerMessageId: response.data.id,
  };
}
