import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { appendWebhookLog } from "@/lib/database";
import { processGoogleWebhookUpdate } from "@/lib/recovery-engine";

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.GOOGLE_WEBHOOK_SECRET;
  const incomingSecret = request.headers.get("x-google-webhook-secret");

  if (configuredSecret && incomingSecret !== configuredSecret) {
    return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
  }

  try {
    const payload = await request.json();
    const result = await processGoogleWebhookUpdate(payload);

    await appendWebhookLog(
      "google",
      typeof payload?.status === "string" ? payload.status : "unknown",
      typeof payload?.recoveryId === "string" ? payload.recoveryId : "unknown",
    );

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid webhook payload",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Webhook processing failed",
      },
      { status: 500 },
    );
  }
}
