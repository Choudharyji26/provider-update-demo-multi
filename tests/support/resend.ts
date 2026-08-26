import type { CreateEmailOptions, CreateEmailResponse } from "resend";

import type { InvoiceEmailClient } from "../../src/notifications/send-invoice-email.ts";

export function resendDouble(): {
  client: InvoiceEmailClient;
  sent: CreateEmailOptions[];
} {
  const sent: CreateEmailOptions[] = [];

  return {
    client: {
      emails: {
        async send(payload): Promise<CreateEmailResponse> {
          sent.push(payload);
          return {
            data: { id: "invoice-email-0001" },
            error: null,
            headers: null,
          };
        },
      },
    },
    sent,
  };
}
