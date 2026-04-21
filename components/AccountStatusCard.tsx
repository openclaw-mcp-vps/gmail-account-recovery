"use client";

import { AlertTriangle, Lock, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkspaceAccount } from "@/lib/types";

interface AccountStatusCardProps {
  account: WorkspaceAccount;
}

function riskTone(score: number) {
  if (score >= 85) return "destructive" as const;
  if (score >= 70) return "secondary" as const;
  return "outline" as const;
}

export function AccountStatusCard({ account }: AccountStatusCardProps) {
  const suspended = account.suspended;

  return (
    <Card className="border-slate-800 bg-[#111827]/70 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3 text-slate-100">
          <span className="truncate">{account.fullName}</span>
          {suspended ? (
            <Lock className="size-4 text-amber-300" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4 text-emerald-400" aria-hidden="true" />
          )}
        </CardTitle>
        <CardDescription className="text-slate-400">{account.primaryEmail}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Badge variant={suspended ? "secondary" : "default"}>
            {suspended ? "Locked" : "Active"}
          </Badge>
          <Badge variant={riskTone(account.riskScore)}>
            Risk score {account.riskScore}
          </Badge>
          <Badge variant="outline">{account.orgUnitPath || "No OU"}</Badge>
        </div>

        <div className="flex items-start gap-2 text-slate-300">
          <AlertTriangle className="mt-0.5 size-4 text-amber-300" aria-hidden="true" />
          <p>{account.lockReason}</p>
        </div>
      </CardContent>
    </Card>
  );
}
