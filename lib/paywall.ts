import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE_NAME = "gar_access";
export const ACCESS_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 30;

interface AccessTokenPayload {
  email: string;
  issuedAt: string;
}

function getSigningSecret() {
  return (
    process.env.PAYWALL_SIGNING_SECRET ??
    process.env.STRIPE_WEBHOOK_SECRET ??
    "local-dev-signing-secret"
  );
}

function signPayload(payload: string) {
  return createHmac("sha256", getSigningSecret()).update(payload).digest("hex");
}

function equalSignatures(expected: string, candidate: string) {
  const expectedBuffer = Buffer.from(expected, "utf8");
  const candidateBuffer = Buffer.from(candidate, "utf8");

  if (expectedBuffer.length !== candidateBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, candidateBuffer);
}

export function createAccessToken(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const issuedAt = Date.now().toString();
  const emailPart = Buffer.from(normalizedEmail, "utf8").toString("base64url");
  const payload = `${emailPart}.${issuedAt}`;
  const signature = signPayload(payload);

  return `${payload}.${signature}`;
}

export function verifyAccessToken(token?: string | null): AccessTokenPayload | null {
  if (!token) {
    return null;
  }

  const [emailPart, issuedAt, signature] = token.split(".");
  if (!emailPart || !issuedAt || !signature) {
    return null;
  }

  const payload = `${emailPart}.${issuedAt}`;
  const expectedSignature = signPayload(payload);

  if (!equalSignatures(expectedSignature, signature)) {
    return null;
  }

  const issuedAtMillis = Number(issuedAt);
  if (!Number.isFinite(issuedAtMillis)) {
    return null;
  }

  if (Date.now() - issuedAtMillis > ACCESS_COOKIE_TTL_SECONDS * 1000) {
    return null;
  }

  const email = Buffer.from(emailPart, "base64url").toString("utf8");
  if (!email.includes("@")) {
    return null;
  }

  return {
    email,
    issuedAt: new Date(issuedAtMillis).toISOString(),
  };
}
