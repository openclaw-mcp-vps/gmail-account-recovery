import { ArrowRight, CheckCircle2, Clock3, ShieldAlert, Workflow } from "lucide-react";
import { PaywallClaimForm } from "@/components/PaywallClaimForm";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const faq = [
  {
    question: "How does automation work with Google Workspace lockouts?",
    answer:
      "Each recovery request triggers a Google Workspace Admin API workflow that checks account state, executes allowed unlock actions, and records a tracking timeline. If Google keeps the account blocked, the case escalates automatically.",
  },
  {
    question: "Do I need to migrate my existing IT ticketing workflow?",
    answer:
      "No migration required. You keep your existing queue, and this service pushes structured recovery tickets via API so your team still works in Jira, Zendesk, Freshservice, or ServiceNow.",
  },
  {
    question: "How is access controlled after payment?",
    answer:
      "Checkout happens on Stripe hosted pages. Once payment clears, a secure server cookie unlocks your workspace dashboard. Access is scoped to your paid team session.",
  },
  {
    question: "What happens when automation cannot recover an account?",
    answer:
      "The engine marks the request as escalated, opens or updates an ITSM ticket, and can notify your escalation inbox so a human technician takes over with full context already captured.",
  },
];

const problems = [
  "Manual lockout triage burns 2-4 IT hours per employee and often repeats the same checklist.",
  "Remote teams lose productivity immediately when Gmail, Calendar, and Drive are blocked.",
  "Google support timelines are unpredictable, leaving SMB IT managers without clear status visibility.",
];

const outcomes = [
  {
    title: "Submit Once",
    description:
      "Capture user, domain, and lockout context in one form. Automation handles API calls and status tracking.",
  },
  {
    title: "Track Live Status",
    description:
      "See each recovery request move through verification, Google processing, resolution, or escalation in one dashboard.",
  },
  {
    title: "Escalate with Context",
    description:
      "When automation cannot resolve a case, a ticket is opened with full request history and business impact details.",
  },
];

export default function LandingPage() {
  return (
    <main className="relative overflow-hidden">
      <section className="section-glow px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="fade-in-up frosted mb-12 rounded-2xl px-5 py-4 text-sm sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[#8b949e]">
                Business Tools • Gmail Account Recovery Automation
              </p>
              <a
                href="/dashboard"
                className="inline-flex items-center gap-2 font-medium text-[#58a6ff] hover:underline"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </header>

          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
            <div className="space-y-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#2f3b4f] bg-[#111d2f] px-3 py-1 text-xs text-[#7eb8ff]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Automated Gmail account recovery for locked users
              </p>

              <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-[#f0f6fc] sm:text-5xl">
                Recover locked employee Gmail accounts in minutes, not hours.
              </h1>

              <p className="max-w-2xl text-lg leading-relaxed text-[#9da7b3]">
                This service automates Google Workspace recovery actions, tracks every
                status change, and escalates unresolved cases into your existing IT
                ticketing queue. Your team spends time on true exceptions instead of
                repeating manual unlock procedures.
              </p>

              <div className="flex flex-wrap gap-3">
                <a
                  href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ size: "lg" })}
                >
                  Start for $29/mo
                </a>
                <a
                  href="/dashboard"
                  className={buttonVariants({ size: "lg", variant: "outline" })}
                >
                  View Product Dashboard
                </a>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#30363d] bg-[#0f141b] p-4">
                  <p className="text-2xl font-semibold text-[#f0f6fc]">2-4 hrs</p>
                  <p className="text-sm text-[#8b949e]">Saved per lockout incident</p>
                </div>
                <div className="rounded-xl border border-[#30363d] bg-[#0f141b] p-4">
                  <p className="text-2xl font-semibold text-[#f0f6fc]">&lt; 20 min</p>
                  <p className="text-sm text-[#8b949e]">Escalation SLA tracking</p>
                </div>
                <div className="rounded-xl border border-[#30363d] bg-[#0f141b] p-4">
                  <p className="text-2xl font-semibold text-[#f0f6fc]">50-500</p>
                  <p className="text-sm text-[#8b949e]">Employee teams served</p>
                </div>
              </div>
            </div>

            <PaywallClaimForm />
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-center gap-3">
            <Clock3 className="h-5 w-5 text-[#f85149]" />
            <h2 className="text-2xl font-semibold text-[#f0f6fc]">The Problem</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {problems.map((item) => (
              <article
                key={item}
                className="tilt-card rounded-2xl border border-[#30363d] bg-[#11161d] p-5"
              >
                <p className="text-sm leading-relaxed text-[#9da7b3]">{item}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-center gap-3">
            <Workflow className="h-5 w-5 text-[#58a6ff]" />
            <h2 className="text-2xl font-semibold text-[#f0f6fc]">How It Works</h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {outcomes.map((outcome) => (
              <article
                key={outcome.title}
                className="rounded-2xl border border-[#30363d] bg-[#11161d] p-5"
              >
                <h3 className="text-lg font-semibold text-[#f0f6fc]">{outcome.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9da7b3]">
                  {outcome.description}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-[#2f3f5f] bg-[#0f1d33] p-6">
            <h3 className="text-lg font-semibold text-[#f0f6fc]">
              Built for IT managers and MSPs running lean teams
            </h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              <li className="flex items-start gap-2 text-sm text-[#b8d4ff]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#58a6ff]" />
                Google Workspace Admin API integration for automated account actions.
              </li>
              <li className="flex items-start gap-2 text-sm text-[#b8d4ff]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#58a6ff]" />
                Webhook-driven updates from Google and payment providers.
              </li>
              <li className="flex items-start gap-2 text-sm text-[#b8d4ff]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#58a6ff]" />
                Ticketing API integration to keep your existing operations workflow.
              </li>
              <li className="flex items-start gap-2 text-sm text-[#b8d4ff]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#58a6ff]" />
                Escalation routing when automation hits policy or verification limits.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-3xl border border-[#30363d] bg-[#11161d] p-8">
          <h2 className="text-3xl font-semibold text-[#f0f6fc]">Simple Pricing</h2>
          <p className="mt-2 max-w-2xl text-[#9da7b3]">
            Designed for teams that need reliable recovery automation without hiring
            dedicated identity specialists.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
            <div className="rounded-2xl border border-[#2f3f5f] bg-[#0f1d33] p-6">
              <p className="text-sm text-[#7eb8ff]">Starter Automation Plan</p>
              <p className="mt-2 text-4xl font-semibold text-[#f0f6fc]">$29/mo</p>
              <ul className="mt-4 space-y-2 text-sm text-[#b8d4ff]">
                <li>Unlimited recovery submissions for one Google Workspace domain</li>
                <li>Live dashboard with status timeline and throughput analytics</li>
                <li>Automatic ticket creation for escalated recoveries</li>
                <li>Email escalation notifications for critical lockouts</li>
              </ul>
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noreferrer"
                className={cn(buttonVariants({ size: "lg" }), "mt-6 inline-flex")}
              >
                Buy With Stripe Hosted Checkout
              </a>
            </div>

            <div className="rounded-2xl border border-[#30363d] bg-[#0d1117] p-6">
              <h3 className="text-lg font-semibold text-[#f0f6fc]">Best For</h3>
              <p className="mt-2 text-sm text-[#9da7b3]">
                IT managers at 50-500 person organizations, distributed teams with
                daily lockouts, and MSPs managing multiple client domains.
              </p>

              <h3 className="mt-6 text-lg font-semibold text-[#f0f6fc]">ROI Snapshot</h3>
              <p className="mt-2 text-sm text-[#9da7b3]">
                Recovering two lockouts per month manually can consume 4-8 IT hours.
                Automating even half of those incidents typically pays for itself in the
                first week.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-semibold text-[#f0f6fc]">FAQ</h2>
          <div className="mt-6 space-y-3">
            {faq.map((item) => (
              <details
                key={item.question}
                className="group rounded-xl border border-[#30363d] bg-[#11161d] p-4"
              >
                <summary className="cursor-pointer list-none font-medium text-[#f0f6fc]">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-[#9da7b3]">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
