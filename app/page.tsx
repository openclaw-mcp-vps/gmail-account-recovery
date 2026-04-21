import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, LifeBuoy, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const faqs = [
  {
    question: "How does LockRescue detect locked Gmail users?",
    answer:
      "LockRescue connects to Google Workspace Admin APIs and continuously checks for suspended or access-blocked users. New lockouts appear in the dashboard within minutes.",
  },
  {
    question: "What happens when automation cannot unlock an account?",
    answer:
      "Every failed automated attempt is escalated to your support queue with full context: user, lock reason, automation logs, and recommended next steps.",
  },
  {
    question: "Can MSPs manage multiple client domains?",
    answer:
      "Yes. MSP teams can connect each Google Workspace tenant and centralize all lockout recoveries in one operational view.",
  },
  {
    question: "How quickly can we go live?",
    answer:
      "Most teams connect Google Workspace, test one recovery, and activate production within 30 minutes.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/20 px-2 py-1 text-xs font-semibold text-sky-200">
              LockRescue
            </div>
            <Badge variant="outline">Business Tools</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/access"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-slate-700 text-slate-200"
              )}
            >
              Unlock Dashboard
            </Link>
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ size: "sm" }), "font-semibold")}
            >
              Open App
            </Link>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-6">
            <Badge variant="secondary" className="bg-sky-500/20 text-sky-200">
              Automated Gmail account recovery for locked users
            </Badge>
            <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight text-slate-100 md:text-5xl">
              Recover locked employee Gmail accounts without burning your IT day.
            </h1>
            <p className="max-w-2xl text-lg text-slate-300">
              LockRescue automatically submits Google Workspace recovery actions, tracks every case,
              and escalates unresolved incidents to human support. Teams cut 2-4 hours of manual work
              per lockout and get employees productive faster.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                className={cn(buttonVariants({ size: "lg" }), "text-base font-semibold")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Start for $29/month
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </a>
              <Link
                href="/access"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-slate-700 text-slate-100"
                )}
              >
                I already paid
              </Link>
            </div>

            <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#0f172a]/80 p-3">
                <div className="text-2xl font-semibold text-slate-100">2-4 hrs</div>
                <p>saved per locked account</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0f172a]/80 p-3">
                <div className="text-2xl font-semibold text-slate-100">50-500</div>
                <p>employee teams supported</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0f172a]/80 p-3">
                <div className="text-2xl font-semibold text-slate-100">Daily</div>
                <p>lockout coverage for remote orgs</p>
              </div>
            </div>
          </div>

          <Card className="border-slate-800 bg-[#111827]/75">
            <CardHeader>
              <CardTitle className="text-slate-100">What You Get</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-slate-300">
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 size-4 text-sky-300" aria-hidden="true" />
                <p>Immediate lockout detection from Google Workspace Admin signals.</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-4 text-emerald-300" aria-hidden="true" />
                <p>Automated recovery actions and case tracking for each affected employee.</p>
              </div>
              <div className="flex items-start gap-3">
                <LifeBuoy className="mt-0.5 size-4 text-amber-300" aria-hidden="true" />
                <p>Escalation handoff to IT ticketing workflows when automation fails.</p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 size-4 text-rose-300" aria-hidden="true" />
                <p>Audit trail for compliance, root-cause analysis, and repeat issue prevention.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="border-y border-slate-800 bg-[#0b1322]/80 py-16">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <Card className="border-slate-800 bg-[#111827]/70">
            <CardHeader>
              <CardTitle className="text-slate-100">The Problem</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-300">
              Gmail lockouts break communication instantly. Small IT teams lose half a day to manual
              recovery forms, repeated status checks, and follow-up tickets.
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-[#111827]/70">
            <CardHeader>
              <CardTitle className="text-slate-100">The Solution</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-300">
              LockRescue runs a consistent playbook every time: detect lockout, attempt automated unlock,
              submit recovery requests, then escalate with complete context if still unresolved.
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-[#111827]/70">
            <CardHeader>
              <CardTitle className="text-slate-100">Who Pays</CardTitle>
            </CardHeader>
            <CardContent className="text-slate-300">
              IT managers and MSP operators at 50-500 person companies that use Google Workspace but do
              not have the headcount for manual lockout operations.
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="border-sky-500/40 bg-sky-500/10">
            <CardHeader>
              <CardTitle className="text-3xl text-slate-100">$29/mo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-slate-200">
              <p>
                One flat subscription for automated lockout recovery, status dashboard, and escalation
                orchestration.
              </p>
              <a
                href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
                className={cn(buttonVariants({ size: "lg" }), "w-full text-base font-semibold")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy LockRescue
              </a>
              <p className="text-sm text-slate-300">
                Hosted Stripe checkout. After payment, return here and unlock your dashboard using the
                same purchase email.
              </p>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-slate-100">Frequently Asked Questions</h2>
            {faqs.map((faq) => (
              <Card key={faq.question} className="border-slate-800 bg-[#111827]/70">
                <CardHeader>
                  <CardTitle className="text-base text-slate-100">{faq.question}</CardTitle>
                </CardHeader>
                <CardContent className="text-slate-300">{faq.answer}</CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
