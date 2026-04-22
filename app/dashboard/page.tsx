import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";
import { readPaywallSessionFromCookies } from "@/lib/paywall";
import { getRecoveryDashboardData } from "@/lib/recovery-engine";
import { getTicketingSettingsForTeam } from "@/lib/ticketing-integrations";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Monitor Gmail account recovery automation, status updates, and escalation workflows.",
};

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const session = readPaywallSessionFromCookies(cookieStore);

  if (!session) {
    redirect("/?paywall=locked");
  }

  const [dashboard, integrationSettings] = await Promise.all([
    getRecoveryDashboardData(session.teamId),
    getTicketingSettingsForTeam(session.teamId),
  ]);

  return (
    <DashboardWorkspace
      dashboard={dashboard}
      integrationSettings={integrationSettings}
      operatorEmail={session.email}
    />
  );
}
