import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { createId, findLatestPaidPurchaseByEmail } from "@/lib/database";
import { attachPaywallCookies, buildNewPaywallSession } from "@/lib/paywall";
import { paywallClaimSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const payload = paywallClaimSchema.parse(await request.json());
    const normalizedEmail = payload.email.toLowerCase();

    const latestPurchase = await findLatestPaidPurchaseByEmail(normalizedEmail);

    if (!latestPurchase && process.env.ALLOW_DEV_PAYWALL_BYPASS !== "1") {
      return NextResponse.json(
        {
          error:
            "No paid Stripe checkout found for that email yet. Complete checkout and wait for webhook confirmation.",
        },
        { status: 404 },
      );
    }

    const teamId = latestPurchase?.teamId ?? createId("team");
    const session = buildNewPaywallSession(normalizedEmail, teamId);
    const response = NextResponse.json({ ok: true, teamId });

    return attachPaywallCookies(response, session);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Could not claim access",
      },
      { status: 500 },
    );
  }
}
