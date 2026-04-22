"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CircleCheckBig,
  Clock,
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RecoveryDashboardData, RecoveryRequest } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type DashboardResponse = RecoveryDashboardData;

interface StatusDashboardProps {
  initialData: DashboardResponse;
  refreshKey?: number;
}

function statusBadgeVariant(status: RecoveryRequest["status"]) {
  switch (status) {
    case "submitted":
      return "neutral" as const;
    case "verification_pending":
      return "info" as const;
    case "google_processing":
      return "warning" as const;
    case "resolved":
      return "success" as const;
    case "escalated_human":
      return "danger" as const;
    case "failed":
      return "danger" as const;
    default:
      return "neutral" as const;
  }
}

function statusLabel(status: RecoveryRequest["status"]) {
  switch (status) {
    case "verification_pending":
      return "Verification Pending";
    case "google_processing":
      return "Google Processing";
    case "escalated_human":
      return "Escalated to Human";
    default:
      return status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  }
}

export function StatusDashboard({ initialData, refreshKey = 0 }: StatusDashboardProps) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/recovery/status", { cache: "no-store" });
      const payload = (await response.json()) as DashboardResponse & { error?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to refresh dashboard");
      }

      setData(payload);
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : "Unable to refresh dashboard",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      void refresh();
    }, 20_000);

    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    if (refreshKey > 0) {
      void refresh();
    }
  }, [refresh, refreshKey]);

  const latestRecoveries = useMemo(() => data.items.slice(0, 8), [data.items]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Recoveries</CardDescription>
            <CardTitle className="text-3xl">
              {data.metrics.activeRecoveries}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-[#8b949e]">
            Submitted, pending verification, and in-flight Google processes.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Resolved (7d)</CardDescription>
            <CardTitle className="text-3xl text-[#3fb950]">
              {data.metrics.resolvedLast7Days}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-[#8b949e]">
            Accounts restored in the last seven days.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Escalations (30d)</CardDescription>
            <CardTitle className="text-3xl text-[#f85149]">
              {data.metrics.escalatedLast30Days}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-[#8b949e]">
            Cases requiring analyst intervention.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Time to Recover</CardDescription>
            <CardTitle className="text-3xl text-[#58a6ff]">
              {data.metrics.averageResolutionMinutes}m
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-[#8b949e]">
            End-to-end automation cycle from submit to resolve.
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Recovery Throughput</CardTitle>
            <CardDescription>
              Daily submitted, resolved, and escalated requests over the past week.
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#30363d] px-3 py-1.5 text-sm text-[#c9d1d9] hover:border-[#58a6ff]"
          >
            {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
            Refresh
          </button>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="resolvedGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#3fb950" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#3fb950" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="submittedGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#58a6ff" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#58a6ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="escalatedGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#f85149" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#f85149" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#30363d" strokeDasharray="3 3" />
                <XAxis dataKey="day" stroke="#8b949e" tickLine={false} axisLine={false} />
                <YAxis stroke="#8b949e" tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#11161d",
                    border: "1px solid #30363d",
                    borderRadius: "12px",
                    color: "#c9d1d9",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  stroke="#58a6ff"
                  fill="url(#submittedGradient)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#3fb950"
                  fill="url(#resolvedGradient)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="escalated"
                  stroke="#f85149"
                  fill="url(#escalatedGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Latest Recovery Tickets</CardTitle>
          <CardDescription>
            Live queue with automation state, ticket linkage, and escalation visibility.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="rounded-lg border border-[#6e2a2a] bg-[#2d1414] px-3 py-2 text-sm text-[#f6cccc]">
              {error}
            </div>
          ) : latestRecoveries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#30363d] p-6 text-sm text-[#8b949e]">
              No recoveries submitted yet. Use the form to launch your first automated
              request.
            </div>
          ) : (
            <div className="space-y-3">
              {latestRecoveries.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#30363d] bg-[#0d1117] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#f0f6fc]">
                        {item.affectedEmail}
                      </h3>
                      <p className="text-xs text-[#8b949e]">
                        Requested by {item.requesterName} for {item.companyName}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusBadgeVariant(item.status)}>
                        {statusLabel(item.status)}
                      </Badge>

                      {item.status === "resolved" && (
                        <CircleCheckBig className="h-4 w-4 text-[#3fb950]" />
                      )}
                      {item.status === "escalated_human" && (
                        <ShieldAlert className="h-4 w-4 text-[#f85149]" />
                      )}
                      {item.status === "failed" && (
                        <AlertTriangle className="h-4 w-4 text-[#f85149]" />
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 text-xs text-[#9da7b3] sm:grid-cols-3">
                    <div>
                      <span className="text-[#6e7681]">Recovery ID:</span> {item.id}
                    </div>
                    <div>
                      <span className="text-[#6e7681]">Google Tracking:</span>{" "}
                      {item.googleTrackingId ?? "pending"}
                    </div>
                    <div>
                      <span className="text-[#6e7681]">Ticket:</span>{" "}
                      {item.ticketUrl ? (
                        <a
                          href={item.ticketUrl}
                          className="text-[#58a6ff] hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {item.ticketId}
                        </a>
                      ) : (
                        item.ticketId ?? "not created"
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#8b949e]">
                    Latest update:{" "}
                    {item.timeline[item.timeline.length - 1]?.message ??
                      "No timeline events yet."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
