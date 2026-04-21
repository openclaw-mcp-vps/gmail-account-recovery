import axios from "axios";
import nodemailer from "nodemailer";

import type { RecoveryRecord } from "@/lib/types";

interface EscalationResult {
  provider: "webhook" | "email" | "local";
  ticketId: string;
  message: string;
}

function buildEscalationPayload(recovery: RecoveryRecord) {
  return {
    title: `Gmail account recovery escalation: ${recovery.email}`,
    priority: recovery.priority,
    recoveryId: recovery.id,
    userEmail: recovery.email,
    requestedBy: recovery.requestedBy,
    lockReason: recovery.lockReason,
    attempts: recovery.automationAttempts,
    statusNotes: recovery.statusNotes,
    createdAt: recovery.createdAt,
  };
}

export function getTicketingIntegrationStatus() {
  return {
    webhookEnabled: Boolean(process.env.TICKETING_WEBHOOK_URL),
    smtpEnabled: Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.SUPPORT_ESCALATION_EMAIL
    ),
  };
}

export async function createEscalationTicket(recovery: RecoveryRecord): Promise<EscalationResult> {
  const payload = buildEscalationPayload(recovery);
  const webhookUrl = process.env.TICKETING_WEBHOOK_URL;

  if (webhookUrl) {
    try {
      const response = await axios.post(webhookUrl, payload, {
        timeout: 12_000,
      });

      const remoteTicketId =
        String(response.data?.ticketId ?? response.data?.id ?? "").trim() ||
        `WH-${Date.now().toString(36).toUpperCase()}`;

      return {
        provider: "webhook",
        ticketId: remoteTicketId,
        message: "Escalation ticket created through IT ticketing webhook.",
      };
    } catch (error) {
      console.error("Ticketing webhook request failed:", error);
    }
  }

  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.SUPPORT_ESCALATION_EMAIL
  ) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_PORT === "465",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const ticketId = `MAIL-${Date.now().toString(36).toUpperCase()}`;

      await transporter.sendMail({
        from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
        to: process.env.SUPPORT_ESCALATION_EMAIL,
        subject: `[${ticketId}] Gmail recovery requires human follow-up`,
        text: JSON.stringify(payload, null, 2),
      });

      return {
        provider: "email",
        ticketId,
        message: "Escalation details emailed to support queue.",
      };
    } catch (error) {
      console.error("SMTP escalation failed:", error);
    }
  }

  return {
    provider: "local",
    ticketId: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
    message:
      "No ticketing integration configured. Created local escalation reference so operations can track this case.",
  };
}
