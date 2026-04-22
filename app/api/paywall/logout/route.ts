import { NextResponse } from "next/server";
import { clearPaywallCookies } from "@/lib/paywall";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  return clearPaywallCookies(response);
}
