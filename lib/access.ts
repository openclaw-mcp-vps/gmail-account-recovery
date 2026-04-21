import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ACCESS_COOKIE_NAME, verifyAccessToken } from "@/lib/paywall";

export async function requirePaidPageAccess(nextPath: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const access = verifyAccessToken(token);

  if (!access) {
    const destination = `/access?next=${encodeURIComponent(nextPath)}`;
    redirect(destination);
  }

  return access;
}

export function requirePaidApiAccess(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  return verifyAccessToken(token);
}
