import { randomUUID } from "node:crypto";

import axios from "axios";

import { readJsonFile, writeJsonFile } from "@/lib/file-store";
import { attemptWorkspaceUnlock, getWorkspaceAccount } from "@/lib/google-workspace";
import { createEscalationTicket } from "@/lib/ticketing-integrations";
import type {
  RecoveryMetrics,
  RecoveryPriority,
  RecoveryRecord,
  RecoveryStatus,
} from "@/lib/types";

const RECOVERIES_FILE = "recoveries.json";

type RecoveryStore = {
  recoveries: RecoveryRecord[];
  updatedAt: string;
};

const DEFAULT_STORE: RecoveryStore = {
  recoveries: [],
  updatedAt: new Date(0).toISOString(),
};

type SubmitRecoveryInput = {
  email: string;
  requestedBy: string;
  lockReason: string;
  priority: RecoveryPriority;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isTerminalStatus(status: RecoveryStatus) {
  return status === "recovered" || status === "failed";
}

async function readStore() {
  return readJsonFile<RecoveryStore>(RECOVERIES_FILE, DEFAULT_STORE);
}

async function writeStore(store: RecoveryStore) {
  await writeJsonFile(RECOVERIES_FILE, store);
}

function byNewestFirst(a: RecoveryRecord, b: RecoveryRecord) {
  return b.createdAt.localeCompare(a.createdAt);
}

function buildMetrics(recoveries: RecoveryRecord[]): RecoveryMetrics {
  if (recoveries.length === 0) {
    return {
      totalRecoveries: 0,
      recoveredAutomatically: 0,
      escalatedToHuman: 0,
      currentlyOpen: 0,
      automationSuccessRate: 0,
      avgResolutionMinutes: 0,
    };
  }

  const recovered = recoveries.filter((item) => item.status === "recovered");
  const escalated = recoveries.filter((item) => item.status === "manual_escalation");
  const open = recoveries.filter((item) => !isTerminalStatus(item.status));

  const resolvedDurations = recovered
    .map((item) => {
      if (!item.resolvedAt) {
        return null;
      }

      return (
        (new Date(item.resolvedAt).getTime() - new Date(item.createdAt).getTime()) /
        (1000 * 60)
      );
    })
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

  const avgResolutionMinutes =
    resolvedDurations.length > 0
      ? resolvedDurations.reduce((sum, value) => sum + value, 0) / resolvedDurations.length
      : 0;

  return {
    totalRecoveries: recoveries.length,
    recoveredAutomatically: recovered.length,
    escalatedToHuman: escalated.length,
    currentlyOpen: open.length,
    automationSuccessRate: Number(((recovered.length / recoveries.length) * 100).toFixed(1)),
    avgResolutionMinutes: Number(avgResolutionMinutes.toFixed(1)),
  };
}

async function saveRecord(record: RecoveryRecord) {
  const store = await readStore();
  const index = store.recoveries.findIndex((item) => item.id === record.id);

  if (index >= 0) {
    store.recoveries[index] = record;
  } else {
    store.recoveries.push(record);
  }

  store.updatedAt = new Date().toISOString();
  await writeStore(store);

  return record;
}

async function submitGoogleSupportRequest(record: RecoveryRecord) {
  const endpoint = process.env.GOOGLE_SUPPORT_ENDPOINT;
  if (!endpoint) {
    return null;
  }

  try {
    const response = await axios.post(
      endpoint,
      {
        type: "gmail_account_recovery",
        email: record.email,
        priority: record.priority,
        lockReason: record.lockReason,
        requestedBy: record.requestedBy,
      },
      { timeout: 12_000 }
    );

    const caseId =
      String(response.data?.caseId ?? response.data?.id ?? "").trim() ||
      `GOOG-${Date.now().toString(36).toUpperCase()}`;

    return caseId;
  } catch (error) {
    console.error("Google support case submission failed:", error);
    return null;
  }
}

export async function submitRecoveryRequest(input: SubmitRecoveryInput) {
  const normalizedEmail = normalizeEmail(input.email);

  const store = await readStore();
  const existingOpen = store.recoveries
    .sort(byNewestFirst)
    .find(
      (record) =>
        record.email === normalizedEmail && !isTerminalStatus(record.status)
    );

  if (existingOpen) {
    return existingOpen;
  }

  const now = new Date().toISOString();
  let record: RecoveryRecord = {
    id: randomUUID(),
    email: normalizedEmail,
    requestedBy: input.requestedBy,
    priority: input.priority,
    lockReason: input.lockReason,
    status: "submitted",
    createdAt: now,
    updatedAt: now,
    automationAttempts: 1,
    statusNotes: "Recovery job accepted and automation started.",
  };

  store.recoveries.push(record);
  store.updatedAt = now;
  await writeStore(store);

  const automatedAttempt = await attemptWorkspaceUnlock(normalizedEmail);

  if (automatedAttempt.success) {
    record = {
      ...record,
      status: "recovered",
      updatedAt: new Date().toISOString(),
      resolvedAt: new Date().toISOString(),
      statusNotes: automatedAttempt.message,
    };

    await saveRecord(record);
    return record;
  }

  const googleCaseId = await submitGoogleSupportRequest(record);
  const escalation = await createEscalationTicket({
    ...record,
    status: "manual_escalation",
    statusNotes: automatedAttempt.message,
  });

  record = {
    ...record,
    status: "manual_escalation",
    googleCaseId: googleCaseId ?? undefined,
    ticketId: escalation.ticketId,
    updatedAt: new Date().toISOString(),
    statusNotes: `${automatedAttempt.message} ${escalation.message}`,
  };

  await saveRecord(record);
  return record;
}

export async function refreshRecoveryStatuses() {
  const store = await readStore();
  let hasChanges = false;

  for (const record of store.recoveries) {
    if (isTerminalStatus(record.status)) {
      continue;
    }

    const account = await getWorkspaceAccount(record.email);

    if (account && account.suspended === false) {
      record.status = "recovered";
      record.resolvedAt = new Date().toISOString();
      record.updatedAt = new Date().toISOString();
      record.statusNotes = "Google account is active again. Case closed automatically.";
      hasChanges = true;
      continue;
    }

    const hoursOpen =
      (Date.now() - new Date(record.createdAt).getTime()) / (1000 * 60 * 60);

    if (hoursOpen > 24 && record.status !== "manual_escalation") {
      record.status = "manual_escalation";
      record.updatedAt = new Date().toISOString();
      record.statusNotes =
        "No automated resolution after 24 hours. Escalated to support queue.";
      hasChanges = true;
    }
  }

  if (hasChanges) {
    store.updatedAt = new Date().toISOString();
    await writeStore(store);
  }

  return store.recoveries.sort(byNewestFirst);
}

export async function getRecoveryOverview(limit = 100) {
  const store = await readStore();
  const sorted = [...store.recoveries].sort(byNewestFirst).slice(0, limit);

  return {
    recoveries: sorted,
    metrics: buildMetrics(sorted),
  };
}

export async function handleGoogleWorkspaceWebhookEvent(payload: unknown) {
  const event = payload as {
    email?: string;
    suspended?: boolean;
    user?: { primaryEmail?: string; suspended?: boolean };
  };

  const email =
    event.email?.toLowerCase() ?? event.user?.primaryEmail?.toLowerCase() ?? null;

  if (!email) {
    return { updated: 0 };
  }

  const isSuspended =
    typeof event.suspended === "boolean"
      ? event.suspended
      : event.user?.suspended ?? true;

  if (isSuspended) {
    return { updated: 0 };
  }

  const store = await readStore();
  let updated = 0;

  for (const record of store.recoveries) {
    if (record.email !== email) {
      continue;
    }

    if (isTerminalStatus(record.status)) {
      continue;
    }

    record.status = "recovered";
    record.resolvedAt = new Date().toISOString();
    record.updatedAt = new Date().toISOString();
    record.statusNotes = "Resolved from Google webhook event.";
    updated += 1;
  }

  if (updated > 0) {
    store.updatedAt = new Date().toISOString();
    await writeStore(store);
  }

  return { updated };
}
