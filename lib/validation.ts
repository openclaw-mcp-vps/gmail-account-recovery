import { z } from "zod";
import { ISSUE_TYPES } from "@/lib/types";

export const recoverySubmissionSchema = z.object({
  requesterName: z
    .string()
    .min(2, "Requester name must be at least 2 characters")
    .max(100),
  requesterEmail: z.string().email("Enter a valid requester email"),
  affectedEmail: z.string().email("Enter a valid affected email"),
  companyName: z.string().min(2).max(120),
  domain: z
    .string()
    .min(3)
    .max(120)
    .regex(/^[a-zA-Z0-9.-]+$/, "Domain can only include letters, numbers, dots and hyphens"),
  issueType: z.enum(ISSUE_TYPES),
  businessImpact: z.string().min(20).max(1000),
});

export type RecoverySubmissionInput = z.infer<typeof recoverySubmissionSchema>;

export const paywallClaimSchema = z.object({
  email: z.string().email(),
});
