import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePaidPageAccess } from "@/lib/access";
import { getGoogleWorkspaceConnectionStatus } from "@/lib/google-workspace";
import { getTicketingIntegrationStatus } from "@/lib/ticketing-integrations";

export const metadata: Metadata = {
  title: "Integrations",
  description: "Configure Google Workspace, ticketing, and webhook integrations.",
};

function StatusBadge({ enabled }: { enabled: boolean }) {
  return <Badge variant={enabled ? "default" : "secondary"}>{enabled ? "Connected" : "Not Connected"}</Badge>;
}

export default async function IntegrationsPage() {
  await requirePaidPageAccess("/settings/integrations");

  const googleStatus = await getGoogleWorkspaceConnectionStatus();
  const ticketingStatus = getTicketingIntegrationStatus();

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-slate-100">Integration Settings</h1>
        <p className="text-slate-300">
          Connect your identity and support systems so account recovery can run unattended.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-slate-100">Google Workspace Admin API</CardTitle>
            <StatusBadge enabled={googleStatus.connected} />
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-300">
            <p>{googleStatus.message}</p>
            <p>Required env vars:</p>
            <ul className="list-disc space-y-1 pl-5 text-slate-400">
              <li>GOOGLE_SERVICE_ACCOUNT_EMAIL</li>
              <li>GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY</li>
              <li>GOOGLE_IMPERSONATED_ADMIN</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-slate-100">IT Ticketing Escalation</CardTitle>
            <StatusBadge enabled={ticketingStatus.webhookEnabled || ticketingStatus.smtpEnabled} />
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-300">
            <p>
              Webhook mode: <span className="text-slate-100">{ticketingStatus.webhookEnabled ? "Enabled" : "Disabled"}</span>
            </p>
            <p>
              Email mode: <span className="text-slate-100">{ticketingStatus.smtpEnabled ? "Enabled" : "Disabled"}</span>
            </p>
            <p className="text-slate-400">
              Configure `TICKETING_WEBHOOK_URL` for direct ticket creation or SMTP variables to route
              escalation emails into your helpdesk inbox.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-[#111827]/70 md:col-span-2">
          <CardHeader>
            <CardTitle className="text-slate-100">Webhook Endpoints</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm text-slate-300 sm:grid-cols-2">
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3">
              <p className="mb-1 text-slate-100">Stripe</p>
              <p className="font-mono text-xs">/api/webhooks/stripe</p>
              <p className="mt-2 text-slate-400">
                Uses `STRIPE_WEBHOOK_SECRET` to confirm paid subscriptions and revoke access on
                cancellation/refund events.
              </p>
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3">
              <p className="mb-1 text-slate-100">Google Workspace</p>
              <p className="font-mono text-xs">/api/webhooks/google</p>
              <p className="mt-2 text-slate-400">
                Optional push updates for lockout status changes. Protect using `GOOGLE_WEBHOOK_SECRET`.
              </p>
            </div>
            <div className="rounded-md border border-slate-700 bg-slate-900/80 p-3 sm:col-span-2">
              <p className="mb-1 text-slate-100">Lemon Squeezy (optional legacy billing)</p>
              <p className="font-mono text-xs">/api/webhooks/lemonsqueezy</p>
              <p className="mt-2 text-slate-400">
                Optional compatibility webhook if your MSP stack still routes billing through Lemon
                Squeezy.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
