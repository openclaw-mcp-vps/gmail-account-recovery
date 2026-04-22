import { createHash } from "node:crypto";
import { google } from "googleapis";
import type { RecoveryIssueType } from "@/lib/types";

const GOOGLE_DIRECTORY_SCOPES = [
  "https://www.googleapis.com/auth/admin.directory.user",
  "https://www.googleapis.com/auth/admin.directory.user.security",
];

export interface GoogleRecoveryResult {
  mode: "live" | "simulation";
  trackingId: string;
  googleCaseUrl?: string;
  nextStatus: "verification_pending" | "escalated_human";
  note: string;
}

function formatPrivateKey(rawKey: string): string {
  return rawKey.replace(/\\n/g, "\n");
}

function buildSimulationTrackingId(input: {
  recoveryId: string;
  affectedEmail: string;
}): string {
  const digest = createHash("sha1")
    .update(`${input.recoveryId}:${input.affectedEmail}`)
    .digest("hex")
    .slice(0, 10);
  return `sim-${digest}`;
}

export async function submitGoogleWorkspaceRecovery(input: {
  recoveryId: string;
  affectedEmail: string;
  issueType: RecoveryIssueType;
}): Promise<GoogleRecoveryResult> {
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const serviceAccountPrivateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  const adminImpersonationEmail = process.env.GOOGLE_ADMIN_IMPERSONATION_EMAIL;

  if (!serviceAccountEmail || !serviceAccountPrivateKey || !adminImpersonationEmail) {
    const trackingId = buildSimulationTrackingId(input);
    return {
      mode: "simulation",
      trackingId,
      googleCaseUrl: `https://admin.google.com/ac/users/${encodeURIComponent(input.affectedEmail)}`,
      nextStatus: "verification_pending",
      note: "Running in simulation mode. Add Google service account credentials to execute live account actions.",
    };
  }

  const auth = new google.auth.JWT({
    email: serviceAccountEmail,
    key: formatPrivateKey(serviceAccountPrivateKey),
    scopes: GOOGLE_DIRECTORY_SCOPES,
    subject: adminImpersonationEmail,
  });

  const directory = google.admin({ version: "directory_v1", auth });

  try {
    await directory.users.get({ userKey: input.affectedEmail });

    if (input.issueType === "locked_out" || input.issueType === "2fa_challenge") {
      await directory.users.update({
        userKey: input.affectedEmail,
        requestBody: {
          suspended: false,
        },
      });
    }

    if (input.issueType === "password_reset") {
      const temporaryPassword = `Temp-${createHash("sha1")
        .update(`${input.affectedEmail}:${Date.now()}`)
        .digest("hex")
        .slice(0, 10)}`;

      await directory.users.update({
        userKey: input.affectedEmail,
        requestBody: {
          changePasswordAtNextLogin: true,
          password: temporaryPassword,
        },
      });
    }

    if (input.issueType === "suspicious_login") {
      await directory.users.signOut({ userKey: input.affectedEmail });
    }

    const trackingId = `gw-${createHash("md5")
      .update(`${input.recoveryId}:${Date.now()}`)
      .digest("hex")
      .slice(0, 12)}`;

    return {
      mode: "live",
      trackingId,
      googleCaseUrl: `https://admin.google.com/ac/users/${encodeURIComponent(input.affectedEmail)}`,
      nextStatus: "verification_pending",
      note: "Recovery request submitted to Google Workspace Admin API.",
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Google Workspace API request failed";

    return {
      mode: "live",
      trackingId: buildSimulationTrackingId(input),
      nextStatus: "escalated_human",
      note: `Google API error: ${errorMessage}`,
    };
  }
}
