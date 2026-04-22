import { NextRequest, NextResponse } from "next/server";
import { readPaywallSessionFromRequest } from "@/lib/paywall";
import { getRecoveryDashboardData } from "@/lib/recovery-engine";

export async function GET(request: NextRequest) {
  const session = readPaywallSessionFromRequest(request);

  if (!session) {
    return NextResponse.json(
      {
        error: "Access denied",
      },
      { status: 403 },
    );
  }

  const dashboard = await getRecoveryDashboardData(session.teamId);
  return NextResponse.json(dashboard);
}
