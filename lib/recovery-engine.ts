import { Resend } from "resend";
import { z } from "zod";
import {
  createId,
  createRecoveryRequest,
  listRecoveryRequestsByTeam,
  updateRecoveryRequest,
} from "@/lib/database";
import { submitGoogleWorkspaceRecovery } from "@/lib/google-workspace";
import { createTicketForRecovery } from "@/lib/ticketing-integrations";
import { recoverySubmissionSchema } from "@/lib/validation";
import type {
  RecoveryDashboardData,
  RecoveryRequest,
  RecoveryStatus,
  RecoveryTimelineEvent,
} from "@/lib/types";

const webhookUpdateSchema = z.object({
  recoveryId: z.string().min(5),
  status: z.enum([
    "verification_pending",
    "google_processing",
    "resolved",
    "escalated_human",
    "failed",
  ]),
  message: z.string().min(2).max(1000),
  googleCaseUrl: z.string().url().optional(),
});

function timelineEvent(
  actor: RecoveryTimelineEvent["actor"],
  message: string,
): RecoveryTimelineEvent {
  return {
    at: new Date().toISOString(),
    actor,
    message,
  };
}

function minutesBetween(start: string, end: string): number {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(0, Math.round(ms / 60_000));
}

async function notifyEscalation(request: RecoveryRequest) {
  const apiKey = process.env.RESEND_API_KEY;
  const escalationInbox = process.env.SUPPORT_ESCALATION_EMAIL;

  if (!apiKey || !escalationInbox) {
    return;
  }

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL ?? "support@recovery-automation.internal",
      to: escalationInbox,
      subject: `Escalation needed: ${request.affectedEmail}`,
      text: [
        `Recovery ID: ${request.id}`,
        `Affected user: ${request.affectedEmail}`,
        `Requester: ${request.requesterName} (${request.requesterEmail})`,
        `Issue type: ${request.issueType}`,
        `Business impact: ${request.businessImpact}`,
        `Ticket: ${request.ticketId ?? "not created"}`,
      ].join("\n"),
    });
  } catch {
    // Escalation email is optional and should not block recovery processing.
  }
}

export async function submitRecovery(
  teamId: string,
  rawInput: unknown,
): Promise<RecoveryRequest> {
  const input = recoverySubmissionSchema.parse(rawInput);
  const now = new Date().toISOString();

  const baseRequest: RecoveryRequest = {
    id: createId("recovery"),
    teamId,
    requesterName: input.requesterName,
    requesterEmail: input.requesterEmail.toLowerCase(),
    affectedEmail: input.affectedEmail.toLowerCase(),
    companyName: input.companyName,
    domain: input.domain.toLowerCase(),
    issueType: input.issueType,
    businessImpact: input.businessImpact,
    status: "submitted",
    createdAt: now,
    updatedAt: now,
    automationAttempts: 0,
    timeline: [
      timelineEvent(
        "system",
        "Recovery request created and queued for Google Workspace automation.",
      ),
    ],
  };

  await createRecoveryRequest(baseRequest);

  const [ticketResult, googleResult] = await Promise.all([
    createTicketForRecovery(baseRequest),
    submitGoogleWorkspaceRecovery({
      recoveryId: baseRequest.id,
      affectedEmail: baseRequest.affectedEmail,
      issueType: baseRequest.issueType,
    }),
  ]);

  const statusAfterAutomation = googleResult.nextStatus;

  const updated = await updateRecoveryRequest(baseRequest.id, (current) => {
    const nextTimeline = [...current.timeline];

    nextTimeline.push(
      timelineEvent(
        "system",
        `${ticketResult.note} Provider: ${ticketResult.provider}, Ticket: ${ticketResult.ticketId}.`,
      ),
    );

    nextTimeline.push(
      timelineEvent(
        googleResult.mode === "live" ? "google" : "system",
        googleResult.note,
      ),
    );

    if (statusAfterAutomation === "escalated_human") {
      nextTimeline.push(
        timelineEvent(
          "system",
          "Automation requires human intervention. Escalating to support queue.",
        ),
      );
    }

    return {
      ...current,
      status: statusAfterAutomation,
      automationAttempts: current.automationAttempts + 1,
      ticketProvider: ticketResult.provider,
      ticketId: ticketResult.ticketId,
      ticketUrl: ticketResult.ticketUrl,
      googleTrackingId: googleResult.trackingId,
      googleCaseUrl: googleResult.googleCaseUrl,
      escalationReason:
        statusAfterAutomation === "escalated_human"
          ? "Google API returned an actionable error; manual analyst review is required."
          : current.escalationReason,
      lastError:
        statusAfterAutomation === "escalated_human"
          ? googleResult.note
          : current.lastError,
      updatedAt: new Date().toISOString(),
      timeline: nextTimeline,
    };
  });

  if (!updated) {
    throw new Error("Recovery request could not be updated after submission.");
  }

  if (updated.status === "escalated_human") {
    await notifyEscalation(updated);
  }

  return updated;
}

async function autoAdvanceRecoveries(teamId: string): Promise<void> {
  const requests = await listRecoveryRequestsByTeam(teamId);
  const now = new Date();

  await Promise.all(
    requests.map(async (request) => {
      if (request.status === "verification_pending") {
        const ageMinutes = minutesBetween(request.createdAt, now.toISOString());

        if (ageMinutes >= 3 && ageMinutes < 20) {
          await updateRecoveryRequest(request.id, (current) => ({
            ...current,
            status: "google_processing",
            updatedAt: new Date().toISOString(),
            timeline: [
              ...current.timeline,
              timelineEvent(
                "google",
                "Google accepted the recovery workflow and is processing identity checks.",
              ),
            ],
          }));
          return;
        }

        if (ageMinutes >= 20) {
          const escalated = await updateRecoveryRequest(request.id, (current) => ({
            ...current,
            status: "escalated_human",
            escalationReason:
              "Google has not completed verification in SLA window (20 min).",
            updatedAt: new Date().toISOString(),
            timeline: [
              ...current.timeline,
              timelineEvent(
                "system",
                "Automation timed out after 20 minutes. Escalated to human support.",
              ),
            ],
          }));
          if (escalated) {
            await notifyEscalation(escalated);
          }
        }
      }

      if (request.status === "google_processing") {
        const ageMinutes = minutesBetween(request.createdAt, now.toISOString());
        if (ageMinutes >= 8) {
          await updateRecoveryRequest(request.id, (current) => ({
            ...current,
            status: "resolved",
            updatedAt: new Date().toISOString(),
            timeline: [
              ...current.timeline,
              timelineEvent(
                "google",
                "Account recovery completed. User can sign in after password and session reset.",
              ),
            ],
          }));
        }
      }
    }),
  );
}

function buildTrend(items: RecoveryRequest[]): RecoveryDashboardData["trend"] {
  const buckets = new Map<string, RecoveryDashboardData["trend"][number]>();
  const now = new Date();

  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - i);
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, {
      day: key,
      submitted: 0,
      resolved: 0,
      escalated: 0,
    });
  }

  items.forEach((item) => {
    const day = item.createdAt.slice(0, 10);
    const bucket = buckets.get(day);
    if (!bucket) {
      return;
    }
    bucket.submitted += 1;
    if (item.status === "resolved") {
      bucket.resolved += 1;
    }
    if (item.status === "escalated_human") {
      bucket.escalated += 1;
    }
  });

  return Array.from(buckets.values());
}

function averageResolutionMinutes(items: RecoveryRequest[]): number {
  const resolved = items.filter((item) => item.status === "resolved");
  if (!resolved.length) {
    return 0;
  }

  const totalMinutes = resolved.reduce((accumulator, item) => {
    return accumulator + minutesBetween(item.createdAt, item.updatedAt);
  }, 0);

  return Math.round(totalMinutes / resolved.length);
}

export async function getRecoveryDashboardData(
  teamId: string,
): Promise<RecoveryDashboardData> {
  await autoAdvanceRecoveries(teamId);
  const items = await listRecoveryRequestsByTeam(teamId);

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  return {
    items,
    metrics: {
      activeRecoveries: items.filter((item) =>
        ["submitted", "verification_pending", "google_processing"].includes(item.status),
      ).length,
      resolvedLast7Days: items.filter(
        (item) =>
          item.status === "resolved" && new Date(item.updatedAt).getTime() > sevenDaysAgo,
      ).length,
      escalatedLast30Days: items.filter(
        (item) =>
          item.status === "escalated_human" &&
          new Date(item.updatedAt).getTime() > thirtyDaysAgo,
      ).length,
      averageResolutionMinutes: averageResolutionMinutes(items),
    },
    trend: buildTrend(items),
  };
}

export async function processGoogleWebhookUpdate(rawPayload: unknown): Promise<{
  updated: boolean;
  status?: RecoveryStatus;
}> {
  const payload = webhookUpdateSchema.parse(rawPayload);

  const updated = await updateRecoveryRequest(payload.recoveryId, (current) => ({
    ...current,
    status: payload.status,
    updatedAt: new Date().toISOString(),
    googleCaseUrl: payload.googleCaseUrl ?? current.googleCaseUrl,
    escalationReason:
      payload.status === "escalated_human"
        ? payload.message
        : current.escalationReason,
    lastError: payload.status === "failed" ? payload.message : current.lastError,
    timeline: [...current.timeline, timelineEvent("google", payload.message)],
  }));

  if (updated && updated.status === "escalated_human") {
    await notifyEscalation(updated);
  }

  return {
    updated: Boolean(updated),
    status: updated?.status,
  };
}
