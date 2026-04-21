import { google } from "googleapis";

import type { WorkspaceAccount } from "@/lib/types";

const fallbackLockedAccounts: WorkspaceAccount[] = [
  {
    primaryEmail: "alex.foster@northbridgehq.com",
    fullName: "Alex Foster",
    suspended: true,
    orgUnitPath: "/Sales",
    lastLoginTime: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    lockReason: "Google flagged high-risk login from a new country.",
    riskScore: 92,
    recoveryStatus: "not_started",
  },
  {
    primaryEmail: "maya.chen@northbridgehq.com",
    fullName: "Maya Chen",
    suspended: true,
    orgUnitPath: "/Finance",
    lastLoginTime: new Date(Date.now() - 1000 * 60 * 160).toISOString(),
    lockReason: "Repeated failed 2FA challenges on a managed device.",
    riskScore: 84,
    recoveryStatus: "not_started",
  },
  {
    primaryEmail: "ryan.kelley@northbridgehq.com",
    fullName: "Ryan Kelley",
    suspended: true,
    orgUnitPath: "/Operations",
    lastLoginTime: new Date(Date.now() - 1000 * 60 * 220).toISOString(),
    lockReason: "User reported lost device; account was proactively suspended.",
    riskScore: 78,
    recoveryStatus: "not_started",
  },
];

function hasWorkspaceCredentials() {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY &&
      process.env.GOOGLE_IMPERSONATED_ADMIN
  );
}

async function getDirectoryClient() {
  if (!hasWorkspaceCredentials()) {
    return null;
  }

  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!privateKey) {
    return null;
  }

  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: privateKey,
    subject: process.env.GOOGLE_IMPERSONATED_ADMIN,
    scopes: ["https://www.googleapis.com/auth/admin.directory.user"],
  });

  return google.admin({ version: "directory_v1", auth });
}

function mapDirectoryUserToLockedAccount(user: Record<string, unknown>): WorkspaceAccount {
  return {
    primaryEmail: String(user.primaryEmail ?? "unknown@example.com"),
    fullName: String(user.name && typeof user.name === "object" ? (user.name as { fullName?: string }).fullName ?? "Unknown User" : "Unknown User"),
    suspended: Boolean(user.suspended ?? true),
    orgUnitPath: String(user.orgUnitPath ?? ""),
    lastLoginTime: user.lastLoginTime ? String(user.lastLoginTime) : undefined,
    lockReason: "Suspended in Google Workspace Admin directory.",
    riskScore: 70,
    recoveryStatus: "not_started",
  };
}

export async function getGoogleWorkspaceConnectionStatus() {
  if (!hasWorkspaceCredentials()) {
    return {
      connected: false,
      mode: "sandbox" as const,
      message:
        "Google Workspace credentials are not configured. The dashboard is running in sandbox mode with realistic sample accounts.",
    };
  }

  try {
    const admin = await getDirectoryClient();
    if (!admin) {
      throw new Error("Google Directory client could not be initialized.");
    }

    await admin.users.list({
      customer: "my_customer",
      maxResults: 1,
    });

    return {
      connected: true,
      mode: "live" as const,
      message: "Connected to Google Workspace Admin API.",
    };
  } catch (error) {
    return {
      connected: false,
      mode: "sandbox" as const,
      message: `Google Workspace API authentication failed: ${(error as Error).message}`,
    };
  }
}

export async function listLockedWorkspaceAccounts() {
  const admin = await getDirectoryClient();

  if (!admin) {
    return fallbackLockedAccounts;
  }

  try {
    const response = await admin.users.list({
      customer: "my_customer",
      maxResults: 100,
      orderBy: "email",
      query: "isSuspended=true",
    });

    const users = response.data.users ?? [];

    return users
      .filter((user) => user.primaryEmail)
      .map((user) => mapDirectoryUserToLockedAccount(user as unknown as Record<string, unknown>));
  } catch (error) {
    console.error("Failed to fetch locked accounts from Google Workspace:", error);
    return fallbackLockedAccounts;
  }
}

export async function getWorkspaceAccount(email: string) {
  const admin = await getDirectoryClient();

  if (!admin) {
    return fallbackLockedAccounts.find((account) => account.primaryEmail === email) ?? null;
  }

  try {
    const response = await admin.users.get({ userKey: email });
    const user = response.data;

    return mapDirectoryUserToLockedAccount(user as unknown as Record<string, unknown>);
  } catch (error) {
    console.error(`Failed to fetch account ${email}:`, error);
    return null;
  }
}

export async function attemptWorkspaceUnlock(email: string) {
  const admin = await getDirectoryClient();

  if (!admin) {
    return {
      success: false,
      message:
        "Google Workspace API credentials are missing. Automatic unlock was skipped and the request will be escalated.",
    };
  }

  try {
    await admin.users.update({
      userKey: email,
      requestBody: {
        suspended: false,
      },
    });

    return {
      success: true,
      message: "Account unsuspended through Google Workspace Admin API.",
    };
  } catch (error) {
    return {
      success: false,
      message: `Google Workspace API rejected automated unlock: ${(error as Error).message}`,
    };
  }
}
