import assert from "node:assert/strict";
import test from "node:test";

import { sendInvoiceEmail } from "../src/notifications/send-invoice-email.ts";
import { resendDouble } from "./support/resend.ts";

test("invoice email uses the Resend shape through a network-free double", async () => {
  const resend = resendDouble();

  const result = await sendInvoiceEmail(resend.client, "recipient@example.invalid");

  assert.deepEqual(result, {
    deliveryClaimed: false,
    providerMessageId: "invoice-email-0001",
  });
  assert.deepEqual(resend.sent, [
    {
      from: "Beacon Metrics <billing@example.invalid>",
      subject: "Your Beacon Metrics invoice is ready",
      text: "Open the dashboard to review your latest invoice.",
      to: "recipient@example.invalid",
    },
  ]);
});
