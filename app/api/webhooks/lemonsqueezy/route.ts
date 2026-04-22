import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { lemonSqueezySetup } from "@lemonsqueezy/lemonsqueezy.js";
import { appendWebhookLog, createId, upsertPurchaseRecord } from "@/lib/database";

lemonSqueezySetup({ apiKey: process.env.LEMONSQUEEZY_API_KEY ?? "" });

function isValidLemonSignature(
  rawBody: string,
  incomingSignature: string | null,
): boolean {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) {
    return true;
  }
  if (!incomingSignature) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");

  if (expected.length !== incomingSignature.length) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(incomingSignature, "utf8"),
  );
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  if (!isValidLemonSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      meta?: { event_name?: string; custom_data?: { team_id?: string } };
      data?: {
        id?: string;
        attributes?: {
          user_email?: string;
          total?: number;
          currency?: string;
          status?: string;
          created_at?: string;
        };
      };
    };

    const eventName = payload.meta?.event_name ?? "unknown";
    const orderId = payload.data?.id ?? createId("ls_order");

    await appendWebhookLog("lemonsqueezy", eventName, String(orderId));

    if (eventName === "order_created" || eventName === "subscription_payment_success") {
      const email = payload.data?.attributes?.user_email;
      if (email) {
        await upsertPurchaseRecord({
          id: createId("purchase"),
          provider: "lemonsqueezy",
          email: email.toLowerCase(),
          teamId: payload.meta?.custom_data?.team_id ?? createId("team"),
          status: payload.data?.attributes?.status === "refunded" ? "refunded" : "paid",
          amountCents: Number(payload.data?.attributes?.total ?? 0),
          currency: (payload.data?.attributes?.currency ?? "USD").toUpperCase(),
          purchasedAt:
            payload.data?.attributes?.created_at ?? new Date().toISOString(),
          sourceReference: `ls:${orderId}`,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Invalid webhook payload",
      },
      { status: 400 },
    );
  }
}
