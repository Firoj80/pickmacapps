import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/dodo/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { verifyDodoSignature } = await import("@/lib/dodo.server");
        const { markPaymentPaid, publicOffer } = await import("@/lib/directory.server");
        const body = await request.text();
        const ok = verifyDodoSignature({
          id: request.headers.get("webhook-id") ?? "",
          timestamp: request.headers.get("webhook-timestamp") ?? "",
          signature: request.headers.get("webhook-signature") ?? "",
          body,
        });
        if (!ok) return new Response("Invalid signature\n", { status: 401 });
        let event: {
          type?: string;
          data?: {
            payment_id?: string;
            total_amount?: number;
            currency?: string;
            customer?: { email?: string };
            metadata?: { submission_id?: string };
          };
        };
        try {
          event = JSON.parse(body) as typeof event;
        } catch {
          return new Response("Invalid JSON\n", { status: 400 });
        }
        console.log("[dodo/webhook] received event:", event.type, "submission_id:", event.data?.metadata?.submission_id ?? "(none)");
        if (event.type === "payment.succeeded") {
          let submissionId = event.data?.metadata?.submission_id?.trim() ?? "";
          if (!submissionId && event.data?.customer?.email) {
            const { findAwaitingPaymentSubmissionByEmail } = await import("@/lib/directory.server");
            submissionId = (await findAwaitingPaymentSubmissionByEmail(event.data.customer.email)) ?? "";
          }
          if (submissionId) {
            const offer = await publicOffer();
            const rawAmount = event.data?.total_amount;
            const amount = rawAmount != null ? Number(rawAmount) : NaN;
            await markPaymentPaid({
              eventId: request.headers.get("webhook-id") ?? submissionId,
              submissionId,
              paymentId: event.data?.payment_id ?? "",
              amountCents: Number.isFinite(amount) && amount >= 0 ? amount : offer.priceCents,
              currency: event.data?.currency ?? "USD",
            });
          } else {
            console.warn("[dodo/webhook] payment.succeeded had no matching submission_id or customer email");
          }
        }
        return Response.json({ received: true });
      },
    },
  },
});
