"use client";

import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Send } from "lucide-react";
import { recoverySubmissionSchema } from "@/lib/validation";
import type { RecoveryRequest } from "@/lib/types";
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
import { Textarea } from "@/components/ui/textarea";

interface RecoveryFormProps {
  onCreated: (request: RecoveryRequest) => void;
}

const defaultFormState = {
  requesterName: "",
  requesterEmail: "",
  affectedEmail: "",
  companyName: "",
  domain: "",
  issueType: "locked_out",
  businessImpact: "",
};

export function RecoveryForm({ onCreated }: RecoveryFormProps) {
  const [formData, setFormData] = useState(defaultFormState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => recoverySubmissionSchema.safeParse(formData).success,
    [formData],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = recoverySubmissionSchema.safeParse(formData);
    if (!parsed.success) {
      setError("Please complete all required fields with valid values.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/recovery/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsed.data),
      });

      const responseBody = (await response.json()) as {
        error?: string;
        recovery?: RecoveryRequest;
      };

      if (!response.ok || !responseBody.recovery) {
        throw new Error(responseBody.error ?? "Could not submit recovery request.");
      }

      onCreated(responseBody.recovery);
      setSuccess(
        `Recovery request ${responseBody.recovery.id} submitted. Tracking against ${responseBody.recovery.affectedEmail}.`,
      );
      setFormData({
        ...defaultFormState,
        companyName: formData.companyName,
        domain: formData.domain,
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unexpected submission error.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-[#2f353d] bg-[#0f141b]">
      <CardHeader>
        <CardTitle>Submit Recovery</CardTitle>
        <CardDescription>
          Capture lockout details once and let the automation handle Google Workspace,
          status updates, and escalation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="requesterName">Requester Name</Label>
              <Input
                id="requesterName"
                value={formData.requesterName}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    requesterName: event.target.value,
                  }))
                }
                placeholder="Ari Johnson"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="requesterEmail">Requester Email</Label>
              <Input
                id="requesterEmail"
                type="email"
                value={formData.requesterEmail}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    requesterEmail: event.target.value,
                  }))
                }
                placeholder="ari@company.com"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="affectedEmail">Locked Account Email</Label>
              <Input
                id="affectedEmail"
                type="email"
                value={formData.affectedEmail}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    affectedEmail: event.target.value,
                  }))
                }
                placeholder="employee@company.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="issueType">Recovery Type</Label>
              <select
                id="issueType"
                className="flex h-10 w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-3 text-sm text-[#c9d1d9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#58a6ff]"
                value={formData.issueType}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    issueType: event.target.value,
                  }))
                }
                required
              >
                <option value="locked_out">Locked Out</option>
                <option value="password_reset">Password Reset Needed</option>
                <option value="2fa_challenge">2FA Recovery Challenge</option>
                <option value="suspicious_login">Suspicious Login Lock</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company</Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    companyName: event.target.value,
                  }))
                }
                placeholder="Northwind Systems"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="domain">Google Workspace Domain</Label>
              <Input
                id="domain"
                value={formData.domain}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    domain: event.target.value,
                  }))
                }
                placeholder="northwindsystems.com"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="businessImpact">Business Impact</Label>
            <Textarea
              id="businessImpact"
              value={formData.businessImpact}
              onChange={(event) =>
                setFormData((current) => ({
                  ...current,
                  businessImpact: event.target.value,
                }))
              }
              placeholder="The user is on customer escalations and cannot access Gmail, Calendar, or Drive."
              required
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button
              type="submit"
              className="min-w-44"
              disabled={!canSubmit || submitting}
            >
              {submitting ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Start Recovery Automation
                </>
              )}
            </Button>

            {!canSubmit && (
              <p className="text-xs text-[#8b949e]">
                Complete all required fields before submitting.
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#6e2a2a] bg-[#2d1414] px-3 py-2 text-sm text-[#f6cccc]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-lg border border-[#1f6f3a] bg-[#0d2618] px-3 py-2 text-sm text-[#bff5cf]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
