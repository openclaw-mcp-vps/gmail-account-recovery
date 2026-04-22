import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { readPaywallSessionFromRequest } from "@/lib/paywall";
import {
  getTicketingSettingsForTeam,
  saveTicketingSettingsForTeam,
} from "@/lib/ticketing-integrations";

export async function GET(request: NextRequest) {
  const session = readPaywallSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const settings = await getTicketingSettingsForTeam(session.teamId);
  return NextResponse.json({ settings });
}

export async function POST(request: NextRequest) {
  const session = readPaywallSessionFromRequest(request);

  if (!session) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const payload = await request.json();
    const settings = await saveTicketingSettingsForTeam(session.teamId, payload);
    return NextResponse.json({ settings });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: error.flatten(),
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Could not save settings",
      },
      { status: 500 },
    );
  }
}
