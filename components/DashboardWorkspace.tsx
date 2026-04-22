"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import type { RecoveryDashboardData, TicketingIntegrationSettings } from "@/lib/types";
import { RecoveryForm } from "@/components/RecoveryForm";
import { StatusDashboard } from "@/components/StatusDashboard";
import { IntegrationSettings } from "@/components/IntegrationSettings";
import { Button } from "@/components/ui/button";

interface DashboardWorkspaceProps {
  dashboard: RecoveryDashboardData;
  integrationSettings: TicketingIntegrationSettings;
  operatorEmail: string;
}

export function DashboardWorkspace({
  dashboard,
  integrationSettings,
  operatorEmail,
}: DashboardWorkspaceProps) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/paywall/logout", {
      method: "POST",
    });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="frosted rounded-2xl px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#8b949e]">
              Recovery Operations Console
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-[#f0f6fc]">
              Gmail Account Recovery Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#30363d] bg-[#0d1117] px-3 py-2">
            <User className="h-4 w-4 text-[#58a6ff]" />
            <span className="text-sm text-[#c9d1d9]">{operatorEmail}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void logout()}
              disabled={loggingOut}
            >
              <LogOut className="h-4 w-4" />
              {loggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </div>
      </header>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <RecoveryForm onCreated={() => setRefreshKey((current) => current + 1)} />
        <IntegrationSettings initialSettings={integrationSettings} />
      </section>

      <StatusDashboard initialData={dashboard} refreshKey={refreshKey} />
    </div>
  );
}
