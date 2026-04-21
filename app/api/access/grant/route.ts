import { NextResponse } from "next/server";
import { z } from "zod";

import { hasActiveEntitlement } from "@/lib/entitlements";
import {
  ACCESS_COOKIE_NAME,
  ACCESS_COOKIE_TTL_SECONDS,
  createAccessToken,
  verifyAccessToken,
} from "@/lib/paywall";

const bodySchema = z.object({
  email: z.string().trim().email(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid work email." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const entitled = await hasActiveEntitlement(email);

  if (!entitled) {
    return NextResponse.json(
      {
        error:
          "No active purchase found for this email yet. If you just paid, wait 15-30 seconds for the webhook to arrive and try again.",
      },
      { status: 403 }
    );
  }

  const token = createAccessToken(email);
  const response = NextResponse.json({ granted: true });

  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: token,
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ACCESS_COOKIE_TTL_SECONDS,
  });

  return response;
}

export async function GET(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const token = cookieHeader
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${ACCESS_COOKIE_NAME}=`))
    ?.split("=")[1];

  const access = verifyAccessToken(token);

  return NextResponse.json({
    granted: Boolean(access),
    email: access?.email ?? null,
  });
}
