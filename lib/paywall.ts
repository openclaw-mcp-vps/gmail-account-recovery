import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const PAYWALL_COOKIE_NAME = "gar_access";
export const TEAM_COOKIE_NAME = "gar_team";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface PaywallSession {
  email: string;
  teamId: string;
  paidAt: string;
  expiresAt: number;
}

interface CookieReader {
  get(name: string): { value: string } | undefined;
}

function secret(): string {
  return (
    process.env.PAYWALL_COOKIE_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    "development-only-change-this-secret"
  );
}

function sign(base64Payload: string): string {
  return createHmac("sha256", secret())
    .update(base64Payload)
    .digest("base64url");
}

export function createPaywallToken(payload: PaywallSession): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = sign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifyPaywallToken(token: string): PaywallSession | null {
  const [encodedPayload, providedSignature] = token.split(".");
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const expectedSignature = sign(encodedPayload);
  if (providedSignature.length !== expectedSignature.length) {
    return null;
  }
  const validSignature = timingSafeEqual(
    Buffer.from(providedSignature),
    Buffer.from(expectedSignature),
  );

  if (!validSignature) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as PaywallSession;

    if (!payload.email || !payload.teamId || !payload.expiresAt) {
      return null;
    }

    if (Date.now() > payload.expiresAt) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function readPaywallToken(reader: CookieReader): string | null {
  return reader.get(PAYWALL_COOKIE_NAME)?.value ?? null;
}

export function readPaywallSessionFromCookies(
  reader: CookieReader,
): PaywallSession | null {
  const token = readPaywallToken(reader);
  if (!token) {
    return null;
  }
  return verifyPaywallToken(token);
}

export function readPaywallSessionFromRequest(
  request: NextRequest,
): PaywallSession | null {
  return readPaywallSessionFromCookies(request.cookies);
}

export function buildNewPaywallSession(
  email: string,
  teamId: string,
  now = new Date(),
): PaywallSession {
  return {
    email,
    teamId,
    paidAt: now.toISOString(),
    expiresAt: now.getTime() + COOKIE_MAX_AGE_SECONDS * 1000,
  };
}

export function attachPaywallCookies(
  response: NextResponse,
  session: PaywallSession,
): NextResponse {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(PAYWALL_COOKIE_NAME, createPaywallToken(session), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    path: "/",
  });

  response.cookies.set(TEAM_COOKIE_NAME, session.teamId, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    path: "/",
  });

  return response;
}

export function clearPaywallCookies(response: NextResponse): NextResponse {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(PAYWALL_COOKIE_NAME, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  response.cookies.set(TEAM_COOKIE_NAME, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
