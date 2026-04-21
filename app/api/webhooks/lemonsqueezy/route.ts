import { NextResponse } from "next/server";

import {
  initLemonSqueezyClient,
  parseLemonSqueezyWebhook,
  verifyLemonSqueezySignature,
} from "@/lib/lemonsqueezy";
import { upsertEntitlement } from "@/lib/entitlements";

const activationEvents = new Set([
  "order_created",
  "subscription_created",
  "subscription_payment_success",
  "subscription_resumed",
]);

const revocationEvents = new Set([
  "subscription_cancelled",
  "subscription_expired",
  "subscription_payment_failed",
]);

export async function POST(request: Request) {
  initLemonSqueezyClient();

  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");
  const signingSecret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;

  if (signingSecret) {
    if (!signature || !verifyLemonSqueezySignature(rawBody, signature, signingSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }
  }

  const webhook = parseLemonSqueezyWebhook(rawBody);

  if (!webhook.email) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const isActivationEvent = activationEvents.has(webhook.eventName);
  const isRevocationEvent = revocationEvents.has(webhook.eventName);

  if (!isActivationEvent && !isRevocationEvent) {
    return NextResponse.json({ received: true, ignored: true });
  }

  await upsertEntitlement({
    email: webhook.email,
    source: "lemonsqueezy",
    status: isActivationEvent ? "active" : "revoked",
    purchasedAt: new Date().toISOString(),
    lastEventId: webhook.eventName,
  });

  return NextResponse.json({ received: true });
}
