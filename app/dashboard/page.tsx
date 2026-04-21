import type { Metadata } from "next";

import { RecoveryDashboard } from "@/components/RecoveryDashboard";
import { requirePaidPageAccess } from "@/lib/access";
import { listLockedWorkspaceAccounts } from "@/lib/google-workspace";
import { getRecoveryOverview, refreshRecoveryStatuses } from "@/lib/recovery-automation";

export const metadata: Metadata = {
  title: "Recovery Dashboard",
  description: "Track Gmail lockouts, automation attempts, and support escalations.",
};

export default async function DashboardPage() {
  await requirePaidPageAccess("/dashboard");

  await refreshRecoveryStatuses();

  const [accounts, overview] = await Promise.all([
    listLockedWorkspaceAccounts(),
    getRecoveryOverview(200),
  ]);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-slate-100">Gmail Recovery Dashboard</h1>
        <p className="max-w-3xl text-slate-300">
          Monitor locked users, submit automated recovery workflows, and escalate unresolved cases with
          full operational context.
        </p>
      </header>

      <RecoveryDashboard
        initialAccounts={accounts}
        initialRecoveries={overview.recoveries}
        initialMetrics={overview.metrics}
      />
    </main>
  );
}
