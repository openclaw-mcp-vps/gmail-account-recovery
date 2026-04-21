import { createHmac, timingSafeEqual } from "node:crypto";

import { lemonSqueezySetup } from "@lemonsqueezy/lemonsqueezy.js";

let initialized = false;

export function initLemonSqueezyClient() {
  if (initialized) {
    return;
  }

  if (!process.env.LEMONSQUEEZY_API_KEY) {
    return;
  }

  lemonSqueezySetup({
    apiKey: process.env.LEMONSQUEEZY_API_KEY,
    onError: (error) => {
      console.error("Lemon Squeezy SDK error:", error);
    },
  });

  initialized = true;
}

export function verifyLemonSqueezySignature(
  rawBody: string,
  signature: string,
  signingSecret: string
) {
  const expected = createHmac("sha256", signingSecret).update(rawBody).digest("hex");

  const expectedBuffer = Buffer.from(expected, "utf8");
  const signatureBuffer = Buffer.from(signature, "utf8");

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

function readEmailFromPayload(payload: Record<string, unknown>) {
  const attributes = payload.data && typeof payload.data === "object"
    ? ((payload.data as { attributes?: Record<string, unknown> }).attributes ?? {})
    : {};

  const customData =
    attributes.custom_data && typeof attributes.custom_data === "object"
      ? (attributes.custom_data as Record<string, unknown>)
      : {};

  const candidate =
    (attributes.user_email as string | undefined) ??
    (attributes.email as string | undefined) ??
    (customData.user_email as string | undefined) ??
    (customData.email as string | undefined);

  return candidate?.trim().toLowerCase() ?? null;
}

export function parseLemonSqueezyWebhook(rawBody: string) {
  const payload = JSON.parse(rawBody) as Record<string, unknown>;
  const meta = (payload.meta ?? {}) as Record<string, unknown>;

  return {
    eventName: String(meta.event_name ?? ""),
    email: readEmailFromPayload(payload),
    payload,
  };
}
