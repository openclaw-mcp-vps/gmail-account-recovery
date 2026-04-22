import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { readPaywallSessionFromRequest } from "@/lib/paywall";
import { submitRecovery } from "@/lib/recovery-engine";

export async function POST(request: NextRequest) {
  const session = readPaywallSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        error: "Access denied. Complete checkout and unlock your dashboard first.",
      },
      { status: 403 },
    );
  }

  try {
    const payload = await request.json();
    const recovery = await submitRecovery(session.teamId, payload);
    return NextResponse.json({ recovery });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Could not submit recovery";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
