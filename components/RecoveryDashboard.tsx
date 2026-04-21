"use client";

import { type FormEvent, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AccountStatusCard } from "@/components/AccountStatusCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type {
  RecoveryMetrics,
  RecoveryPriority,
  RecoveryRecord,
  WorkspaceAccount,
} from "@/lib/types";

interface RecoveryDashboardProps {
  initialAccounts: WorkspaceAccount[];
  initialRecoveries: RecoveryRecord[];
  initialMetrics: RecoveryMetrics;
}

const statusStyle: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  recovered: "default",
  submitted: "secondary",
  queued: "secondary",
  google_review: "outline",
  manual_escalation: "destructive",
  failed: "destructive",
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString();
}

function shortStatusName(value: string) {
  return value.replace("_", " ");
}

export function RecoveryDashboard({
  initialAccounts,
  initialRecoveries,
  initialMetrics,
}: RecoveryDashboardProps) {
  const [accounts, setAccounts] = useState(initialAccounts);
  const [recoveries, setRecoveries] = useState(initialRecoveries);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [email, setEmail] = useState("");
  const [lockReason, setLockReason] = useState(
    "User cannot pass Google sign-in verification after device replacement."
  );
  const [priority, setPriority] = useState<RecoveryPriority>("high");
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const trendData = useMemo(() => {
    const lastSevenDays = new Map<string, { day: string; opened: number; closed: number }>();

    for (let dayOffset = 6; dayOffset >= 0; dayOffset -= 1) {
      const day = new Date();
      day.setDate(day.getDate() - dayOffset);
      const label = day.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });

      lastSevenDays.set(label, { day: label, opened: 0, closed: 0 });
    }

    for (const recovery of recoveries) {
      const openedLabel = new Date(recovery.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });

      if (lastSevenDays.has(openedLabel)) {
        const existing = lastSevenDays.get(openedLabel);
        if (existing) existing.opened += 1;
      }

      if (recovery.resolvedAt) {
        const closedLabel = new Date(recovery.resolvedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });

        if (lastSevenDays.has(closedLabel)) {
          const existing = lastSevenDays.get(closedLabel);
          if (existing) existing.closed += 1;
        }
      }
    }

    return [...lastSevenDays.values()];
  }, [recoveries]);

  async function refreshDashboard() {
    setRefreshing(true);
    setErrorMessage(null);

    try {
      const [recoveryRes, workspaceRes] = await Promise.all([
        fetch("/api/recovery/status?limit=200", { cache: "no-store" }),
        fetch("/api/google-workspace", { cache: "no-store" }),
      ]);

      if (!recoveryRes.ok) {
        throw new Error("Could not load recovery timeline.");
      }

      if (!workspaceRes.ok) {
        throw new Error("Could not load locked Google accounts.");
      }

      const recoveryData = (await recoveryRes.json()) as {
        recoveries: RecoveryRecord[];
        metrics: RecoveryMetrics;
      };
      const workspaceData = (await workspaceRes.json()) as {
        accounts: WorkspaceAccount[];
      };

      setRecoveries(recoveryData.recoveries);
      setMetrics(recoveryData.metrics);
      setAccounts(workspaceData.accounts);
      setInfoMessage("Dashboard refreshed with the latest account and recovery state.");
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const response = await fetch("/api/recovery/submit", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email,
          lockReason,
          priority,
        }),
      });

      const payload = (await response.json()) as { error?: string; recovery?: RecoveryRecord };

      if (!response.ok) {
        throw new Error(payload.error ?? "Recovery submission failed.");
      }

      setEmail("");
      setInfoMessage(
        `Recovery request queued for ${payload.recovery?.email}. Automation has already started.`
      );
      await refreshDashboard();
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader>
            <CardDescription className="text-slate-400">Open recoveries</CardDescription>
            <CardTitle className="text-3xl text-slate-100">{metrics.currentlyOpen}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader>
            <CardDescription className="text-slate-400">Automation success rate</CardDescription>
            <CardTitle className="text-3xl text-slate-100">
              {metrics.automationSuccessRate}%
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader>
            <CardDescription className="text-slate-400">Escalated to humans</CardDescription>
            <CardTitle className="text-3xl text-slate-100">{metrics.escalatedToHuman}</CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-slate-800 bg-[#111827]/70">
          <CardHeader>
            <CardDescription className="text-slate-400">Avg. resolution time</CardDescription>
            <CardTitle className="text-3xl text-slate-100">
              {metrics.avgResolutionMinutes}m
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-slate-800 bg-[#111827]/70">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-slate-100">Submit a new recovery</CardTitle>
            <CardDescription className="text-slate-400">
              Start an automated recovery workflow for a locked employee account.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={refreshDashboard}
            disabled={refreshing || submitting}
            className="border-slate-700 text-slate-200"
          >
            {refreshing ? (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="mr-2 size-4" aria-hidden="true" />
            )}
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="recovery-email" className="text-slate-200">
                Employee email
              </Label>
              <Input
                id="recovery-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.com"
                className="border-slate-700 bg-slate-900/80 text-slate-100"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recovery-priority" className="text-slate-200">
                Priority
              </Label>
              <select
                id="recovery-priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value as RecoveryPriority)}
                className="h-9 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100"
              >
                <option value="high">High - blocked employee</option>
                <option value="medium">Medium - same-day restore</option>
                <option value="low">Low - planned maintenance</option>
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="recovery-reason" className="text-slate-200">
                Lock reason
              </Label>
              <Textarea
                id="recovery-reason"
                required
                minLength={10}
                value={lockReason}
                onChange={(event) => setLockReason(event.target.value)}
                className="min-h-[96px] border-slate-700 bg-slate-900/80 text-slate-100"
              />
            </div>

            <div className="md:col-span-2 flex items-center gap-3">
              <Button type="submit" disabled={submitting || refreshing}>
                {submitting ? (
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Start Recovery Automation
              </Button>
              {infoMessage ? <p className="text-sm text-emerald-300">{infoMessage}</p> : null}
              {errorMessage ? <p className="text-sm text-red-300">{errorMessage}</p> : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-slate-900/80">
          <TabsTrigger value="overview">Recovery Overview</TabsTrigger>
          <TabsTrigger value="accounts">Locked Accounts</TabsTrigger>
          <TabsTrigger value="history">Audit Trail</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="border-slate-800 bg-[#111827]/70">
            <CardHeader>
              <CardTitle className="text-slate-100">7-day recovery throughput</CardTitle>
              <CardDescription className="text-slate-400">
                Opened vs closed incidents helps you see if the queue is shrinking.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis allowDecimals={false} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#1e293b",
                      color: "#e2e8f0",
                    }}
                  />
                  <Bar dataKey="opened" name="Opened" fill="#f97316" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="closed" name="Closed" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts" className="space-y-4">
          {accounts.length === 0 ? (
            <Card className="border-slate-800 bg-[#111827]/70">
              <CardContent className="pt-6 text-slate-300">
                No locked accounts detected right now.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {accounts.map((account) => (
                <AccountStatusCard key={account.primaryEmail} account={account} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card className="border-slate-800 bg-[#111827]/70">
            <CardHeader>
              <CardTitle className="text-slate-100">Recovery log</CardTitle>
              <CardDescription className="text-slate-400">
                Every automation attempt and escalation is recorded for auditability.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead>Ticket</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recoveries.map((recovery) => (
                    <TableRow key={recovery.id}>
                      <TableCell className="text-slate-200">{recovery.email}</TableCell>
                      <TableCell>
                        <Badge variant={statusStyle[recovery.status] ?? "outline"}>
                          {shortStatusName(recovery.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize text-slate-300">
                        {recovery.priority}
                      </TableCell>
                      <TableCell className="text-slate-300">{formatDate(recovery.createdAt)}</TableCell>
                      <TableCell className="text-slate-300">{formatDate(recovery.updatedAt)}</TableCell>
                      <TableCell className="text-slate-300">{recovery.ticketId ?? "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
