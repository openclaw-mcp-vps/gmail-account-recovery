import { NextResponse } from "next/server";

import { handleGoogleWorkspaceWebhookEvent } from "@/lib/recovery-automation";

function verifyWebhookSecret(receivedSecret: string | null) {
  if (!process.env.GOOGLE_WEBHOOK_SECRET) {
    return true;
  }

  return receivedSecret === process.env.GOOGLE_WEBHOOK_SECRET;
}

export async function POST(request: Request) {
  const receivedSecret = request.headers.get("x-webhook-secret");

  if (!verifyWebhookSecret(receivedSecret)) {
    return NextResponse.json({ error: "Invalid webhook secret." }, { status: 401 });
  }

  const body = (await request.json()) as {
    message?: { data?: string };
    [key: string]: unknown;
  };

  let payload: unknown = body;

  if (body.message?.data) {
    try {
      const decoded = Buffer.from(body.message.data, "base64").toString("utf8");
      payload = JSON.parse(decoded);
    } catch {
      payload = body;
    }
  }

  const result = await handleGoogleWorkspaceWebhookEvent(payload);

  return NextResponse.json({
    received: true,
    updatedRecoveries: result.updated,
  });
}
