export const RECOVERY_STATUSES = [
  "submitted",
  "verification_pending",
  "google_processing",
  "resolved",
  "escalated_human",
  "failed",
] as const;

export const ISSUE_TYPES = [
  "locked_out",
  "suspicious_login",
  "password_reset",
  "2fa_challenge",
] as const;

export type RecoveryStatus = (typeof RECOVERY_STATUSES)[number];
export type RecoveryIssueType = (typeof ISSUE_TYPES)[number];

export type TimelineActor = "system" | "google" | "human_support" | "customer";

export interface RecoveryTimelineEvent {
  at: string;
  actor: TimelineActor;
  message: string;
}

export interface RecoveryRequest {
  id: string;
  teamId: string;
  requesterName: string;
  requesterEmail: string;
  affectedEmail: string;
  companyName: string;
  domain: string;
  issueType: RecoveryIssueType;
  businessImpact: string;
  status: RecoveryStatus;
  createdAt: string;
  updatedAt: string;
  automationAttempts: number;
  googleTrackingId?: string;
  googleCaseUrl?: string;
  ticketProvider?: string;
  ticketId?: string;
  ticketUrl?: string;
  escalationReason?: string;
  lastError?: string;
  timeline: RecoveryTimelineEvent[];
}

export interface TicketingIntegrationSettings {
  teamId: string;
  enabled: boolean;
  provider: "none" | "jira" | "zendesk" | "freshservice" | "servicenow";
  apiBaseUrl: string;
  apiToken: string;
  projectKey: string;
  defaultAssigneeEmail: string;
  updatedAt: string;
}

export interface PurchaseRecord {
  id: string;
  provider: "stripe" | "lemonsqueezy";
  email: string;
  teamId: string;
  status: "paid" | "refunded";
  amountCents: number;
  currency: string;
  purchasedAt: string;
  sourceReference: string;
}

export interface WebhookLog {
  id: string;
  provider: "google" | "stripe" | "lemonsqueezy";
  receivedAt: string;
  eventType: string;
  sourceReference: string;
}

export interface DatabaseSchema {
  recoveryRequests: RecoveryRequest[];
  ticketingIntegrations: TicketingIntegrationSettings[];
  purchases: PurchaseRecord[];
  webhookLogs: WebhookLog[];
}

export interface RecoveryDashboardData {
  items: RecoveryRequest[];
  metrics: {
    activeRecoveries: number;
    resolvedLast7Days: number;
    escalatedLast30Days: number;
    averageResolutionMinutes: number;
  };
  trend: Array<{
    day: string;
    submitted: number;
    resolved: number;
    escalated: number;
  }>;
}
