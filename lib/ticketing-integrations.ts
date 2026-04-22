import axios from "axios";
import { z } from "zod";
import {
  createId,
  getTicketingIntegrationByTeam,
  upsertTicketingIntegration,
} from "@/lib/database";
import type {
  RecoveryRequest,
  TicketingIntegrationSettings,
} from "@/lib/types";

const integrationSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(["none", "jira", "zendesk", "freshservice", "servicenow"]),
  apiBaseUrl: z.string().url().or(z.literal("")),
  apiToken: z.string().max(512),
  projectKey: z.string().max(100),
  defaultAssigneeEmail: z.string().email().or(z.literal("")),
});

export type TicketingFormInput = z.infer<typeof integrationSchema>;

export async function getTicketingSettingsForTeam(
  teamId: string,
): Promise<TicketingIntegrationSettings> {
  const existing = await getTicketingIntegrationByTeam(teamId);

  if (existing) {
    return existing;
  }

  return {
    teamId,
    enabled: false,
    provider: "none",
    apiBaseUrl: "",
    apiToken: "",
    projectKey: "",
    defaultAssigneeEmail: "",
    updatedAt: new Date().toISOString(),
  };
}

export async function saveTicketingSettingsForTeam(
  teamId: string,
  input: TicketingFormInput,
): Promise<TicketingIntegrationSettings> {
  const parsed = integrationSchema.parse(input);
  const settings: TicketingIntegrationSettings = {
    teamId,
    ...parsed,
    updatedAt: new Date().toISOString(),
  };

  return upsertTicketingIntegration(settings);
}

interface TicketResult {
  ticketId: string;
  ticketUrl?: string;
  provider: string;
  note: string;
}

function fallbackTicket(provider: string): TicketResult {
  const ticketId = createId("ticket");
  return {
    ticketId,
    provider,
    note: "Fallback local ticket generated because external API integration is not fully configured.",
  };
}

export async function createTicketForRecovery(
  recovery: RecoveryRequest,
): Promise<TicketResult> {
  const settings = await getTicketingSettingsForTeam(recovery.teamId);

  if (!settings.enabled || settings.provider === "none") {
    return fallbackTicket("none");
  }

  if (!settings.apiBaseUrl || !settings.apiToken) {
    return {
      ...fallbackTicket(settings.provider),
      note: "Ticketing provider enabled but missing API URL or token. Update integration settings.",
    };
  }

  const basePayload = {
    summary: `Gmail recovery for ${recovery.affectedEmail}`,
    description: `Employee lockout impacts productivity.\n\nIssue: ${recovery.issueType}\nBusiness impact: ${recovery.businessImpact}\nRequester: ${recovery.requesterName} (${recovery.requesterEmail})\nRecovery ID: ${recovery.id}`,
    priority: recovery.issueType === "suspicious_login" ? "high" : "normal",
    assignee: settings.defaultAssigneeEmail || undefined,
    projectKey: settings.projectKey || undefined,
  };

  try {
    const response = await axios.post(
      `${settings.apiBaseUrl.replace(/\/$/, "")}/tickets`,
      basePayload,
      {
        headers: {
          Authorization: `Bearer ${settings.apiToken}`,
          "Content-Type": "application/json",
        },
        timeout: 12_000,
      },
    );

    const responseData = response.data as {
      id?: string;
      key?: string;
      url?: string;
      ticketUrl?: string;
    };

    const ticketId = responseData.id || responseData.key || createId("ticket");

    return {
      ticketId,
      ticketUrl: responseData.url || responseData.ticketUrl,
      provider: settings.provider,
      note: "Ticket created in external ITSM platform.",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ticketing API error";
    return {
      ...fallbackTicket(settings.provider),
      note: `External ticket creation failed: ${message}`,
    };
  }
}
