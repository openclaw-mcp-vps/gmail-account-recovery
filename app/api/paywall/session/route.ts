import { NextRequest, NextResponse } from "next/server";
import { readPaywallSessionFromRequest } from "@/lib/paywall";

export async function GET(request: NextRequest) {
  const session = readPaywallSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ active: false });
  }

  return NextResponse.json({
    active: true,
    email: session.email,
    teamId: session.teamId,
    expiresAt: session.expiresAt,
  });
}
