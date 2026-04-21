import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import { requirePaidApiAccess } from "@/lib/access";
import {
  attemptWorkspaceUnlock,
  getGoogleWorkspaceConnectionStatus,
  listLockedWorkspaceAccounts,
} from "@/lib/google-workspace";

const unlockSchema = z.object({
  email: z.string().trim().email(),
});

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

  const [accounts, connection] = await Promise.all([
    listLockedWorkspaceAccounts(),
    getGoogleWorkspaceConnectionStatus(),
  ]);

  return NextResponse.json({
    accounts,
    connection,
    requestedBy: access.email,
  });
}

export async function POST(request: NextRequest) {
  const access = requirePaidApiAccess(request);
  if (!access) {
    return paymentRequiredResponse();
  }

  const parsed = unlockSchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid user email is required." },
      { status: 400 }
    );
  }

  const result = await attemptWorkspaceUnlock(parsed.data.email.toLowerCase());

  return NextResponse.json({
    ...result,
    requestedBy: access.email,
  });
}
