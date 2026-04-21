import { createHmac, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { upsertEntitlement } from "@/lib/entitlements";

type StripeEvent = {
  id: string;
  type: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

function verifyStripeSignature(rawBody: string, signatureHeader: string, secret: string) {
  const elements = signatureHeader.split(",").map((entry) => entry.trim());
  const timestamp = elements.find((entry) => entry.startsWith("t="))?.slice(2);
  const signatures = elements
    .filter((entry) => entry.startsWith("v1="))
    .map((entry) => entry.slice(3));

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = createHmac("sha256", secret).update(signedPayload).digest("hex");

  return signatures.some((candidate) => {
    const expectedBuffer = Buffer.from(expected, "utf8");
    const candidateBuffer = Buffer.from(candidate, "utf8");

    if (expectedBuffer.length !== candidateBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, candidateBuffer);
  });
}

function extractEmail(object?: Record<string, unknown>) {
  if (!object) {
    return null;
  }

  const customerDetails = object.customer_details as
    | { email?: string }
    | undefined;

  const metadata = object.metadata as Record<string, string> | undefined;

  return (
    customerDetails?.email?.toLowerCase() ??
    (object.customer_email as string | undefined)?.toLowerCase() ??
    metadata?.email?.toLowerCase() ??
    null
  );
}

function isActivationEvent(type: string) {
  return (
    type === "checkout.session.completed" ||
    type === "invoice.payment_succeeded" ||
    type === "customer.subscription.created" ||
    type === "customer.subscription.updated"
  );
}

function isRevocationEvent(type: string) {
  return (
    type === "customer.subscription.deleted" ||
    type === "charge.refunded" ||
    type === "charge.dispute.created"
  );
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signatureHeader = request.headers.get("stripe-signature");

  if (webhookSecret) {
    if (!signatureHeader || !verifyStripeSignature(rawBody, signatureHeader, webhookSecret)) {
      return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 401 });
    }
  }

  const event = JSON.parse(rawBody) as StripeEvent;
  const object = event.data?.object;
  const email = extractEmail(object);

  if (!email) {
    return NextResponse.json({ received: true, ignored: true });
  }

  if (isActivationEvent(event.type)) {
    await upsertEntitlement({
      email,
      source: "stripe",
      status: "active",
      purchasedAt: new Date().toISOString(),
      customerId: (object?.customer as string | undefined) ?? undefined,
      lastEventId: event.id,
    });
  }

  if (isRevocationEvent(event.type)) {
    await upsertEntitlement({
      email,
      source: "stripe",
      status: "revoked",
      purchasedAt: new Date().toISOString(),
      customerId: (object?.customer as string | undefined) ?? undefined,
      lastEventId: event.id,
    });
  }

  return NextResponse.json({ received: true });
}
