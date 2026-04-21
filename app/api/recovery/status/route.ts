import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { requirePaidApiAccess } from "@/lib/access";
import { getRecoveryOverview, refreshRecoveryStatuses } from "@/lib/recovery-automation";

function paymentRequiredResponse() {
  return NextResponse.json(
    {
      error: "Payment required. Complete checkout and unlock access first.",
    },
    { status: 402 }
  );
}

export async function GET(request: NextRequest) {
  const access = requirePaidApiAccess(request);
  if (!access) {
    return paymentRequiredResponse();
  }

  await refreshRecoveryStatuses();

  const limitParam = Number(
    new URL(request.url).searchParams.get("limit") ?? "100"
  );
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 300) : 100;

  const overview = await getRecoveryOverview(limit);

  return NextResponse.json({
    ...overview,
    requestedBy: access.email,
  });
}
