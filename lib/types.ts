export type RecoveryStatus =
  | "queued"
  | "submitted"
  | "google_review"
  | "recovered"
  | "manual_escalation"
  | "failed";

export type RecoveryPriority = "low" | "medium" | "high";

export interface WorkspaceAccount {
  primaryEmail: string;
  fullName: string;
  suspended: boolean;
  orgUnitPath?: string;
  lastLoginTime?: string;
  lockReason: string;
  riskScore: number;
  recoveryStatus: RecoveryStatus | "not_started";
}

export interface RecoveryRecord {
  id: string;
  email: string;
  requestedBy: string;
  priority: RecoveryPriority;
  lockReason: string;
  status: RecoveryStatus;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  automationAttempts: number;
  googleCaseId?: string;
  ticketId?: string;
  statusNotes?: string;
}

export interface RecoveryMetrics {
  totalRecoveries: number;
  recoveredAutomatically: number;
  escalatedToHuman: number;
  currentlyOpen: number;
  automationSuccessRate: number;
  avgResolutionMinutes: number;
}

export interface EntitlementRecord {
  email: string;
  status: "active" | "revoked";
  source: "stripe" | "lemonsqueezy" | "manual";
  customerId?: string;
  lastEventId?: string;
  purchasedAt: string;
  updatedAt: string;
}
