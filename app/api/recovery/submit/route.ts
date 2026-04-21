import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import { requirePaidApiAccess } from "@/lib/access";
import { submitRecoveryRequest } from "@/lib/recovery-automation";

const requestSchema = z.object({
  email: z.string().trim().email(),
  lockReason: z
    .string()
    .trim()
    .min(10, "Please provide enough detail for support.")
    .max(500),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
});

function paymentRequiredResponse() {
  return NextResponse.json(
    {
      error: "Payment required. Complete checkout and unlock access first.",
    },
    { status: 402 }
  );
}

export async function POST(request: NextRequest) {
  const access = requirePaidApiAccess(request);
  if (!access) {
    return paymentRequiredResponse();
  }

  const payload = requestSchema.safeParse(await request.json());

  if (!payload.success) {
    return NextResponse.json(
      {
        error: "Invalid recovery request payload.",
        details: payload.error.flatten(),
      },
      { status: 400 }
    );
  }

  const recovery = await submitRecoveryRequest({
    email: payload.data.email,
    requestedBy: access.email,
    lockReason: payload.data.lockReason,
    priority: payload.data.priority,
  });

  return NextResponse.json({ recovery });
}
