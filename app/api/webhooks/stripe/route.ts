import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendWebhookLog, createId, upsertPurchaseRecord } from "@/lib/database";

function parseStripeSignatureHeader(header: string): {
  timestamp: string | null;
  signatures: string[];
} {
  const parts = header.split(",").map((entry) => entry.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2) ?? null;
  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));
  return { timestamp, signatures };
}

function secureEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

function verifyStripeSignature(rawBody: string, signatureHeader: string | null): boolean {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return true;
  }

  if (!signatureHeader) {
    return false;
  }

  const { timestamp, signatures } = parseStripeSignatureHeader(signatureHeader);
  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSignature = createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex");

  return signatures.some((candidate) => secureEqualHex(expectedSignature, candidate));
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      id?: string;
      type?: string;
      data?: {
        object?: {
          id?: string;
          status?: string;
          currency?: string;
          amount_total?: number;
          customer_email?: string;
          customer_details?: {
            email?: string;
          };
          metadata?: Record<string, string | undefined>;
          created?: number;
        };
      };
    };

    const eventId = payload.id ?? createId("stripe_event");
    const eventType = payload.type ?? "unknown";

    await appendWebhookLog("stripe", eventType, eventId);

    if (eventType === "checkout.session.completed") {
      const obj = payload.data?.object;
      const email = obj?.customer_email ?? obj?.customer_details?.email;
      if (email) {
        await upsertPurchaseRecord({
          id: createId("purchase"),
          provider: "stripe",
          email: email.toLowerCase(),
          teamId: obj?.metadata?.team_id ?? createId("team"),
          status: "paid",
          amountCents: Number(obj?.amount_total ?? 0),
          currency: (obj?.currency ?? "usd").toUpperCase(),
          purchasedAt: obj?.created
            ? new Date(obj.created * 1000).toISOString()
            : new Date().toISOString(),
          sourceReference: `stripe:${obj?.id ?? eventId}`,
        });
      }
    }

    if (eventType === "charge.refunded") {
      const obj = payload.data?.object;
      const email = obj?.customer_email ?? obj?.customer_details?.email;
      if (email) {
        await upsertPurchaseRecord({
          id: createId("purchase"),
          provider: "stripe",
          email: email.toLowerCase(),
          teamId: obj?.metadata?.team_id ?? createId("team"),
          status: "refunded",
          amountCents: Number(obj?.amount_total ?? 0),
          currency: (obj?.currency ?? "usd").toUpperCase(),
          purchasedAt: new Date().toISOString(),
          sourceReference: `stripe:${obj?.id ?? eventId}`,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Invalid Stripe webhook body",
      },
      { status: 400 },
    );
  }
}
