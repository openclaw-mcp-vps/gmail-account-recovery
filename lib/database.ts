import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  DatabaseSchema,
  PurchaseRecord,
  RecoveryRequest,
  TicketingIntegrationSettings,
  WebhookLog,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "recovery-db.json");

const defaultDatabase = (): DatabaseSchema => ({
  recoveryRequests: [],
  ticketingIntegrations: [],
  purchases: [],
  webhookLogs: [],
});

let writeQueue = Promise.resolve();

async function ensureDatabaseFile() {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    await readFile(DB_PATH, "utf8");
  } catch {
    await writeFile(DB_PATH, JSON.stringify(defaultDatabase(), null, 2), "utf8");
  }
}

function normalizeDatabaseShape(data: Partial<DatabaseSchema>): DatabaseSchema {
  return {
    recoveryRequests: Array.isArray(data.recoveryRequests)
      ? data.recoveryRequests
      : [],
    ticketingIntegrations: Array.isArray(data.ticketingIntegrations)
      ? data.ticketingIntegrations
      : [],
    purchases: Array.isArray(data.purchases) ? data.purchases : [],
    webhookLogs: Array.isArray(data.webhookLogs) ? data.webhookLogs : [],
  };
}

async function readDatabase(): Promise<DatabaseSchema> {
  await ensureDatabaseFile();
  try {
    const raw = await readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return normalizeDatabaseShape(parsed);
  } catch {
    return defaultDatabase();
  }
}

async function writeDatabase(db: DatabaseSchema) {
  const tempPath = `${DB_PATH}.tmp`;
  await writeFile(tempPath, JSON.stringify(db, null, 2), "utf8");
  await rename(tempPath, DB_PATH);
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function getDatabaseSnapshot(): Promise<DatabaseSchema> {
  return enqueue(() => readDatabase());
}

export async function withDatabase<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>,
): Promise<T> {
  return enqueue(async () => {
    const db = await readDatabase();
    const result = await mutator(db);
    await writeDatabase(db);
    return result;
  });
}

export function createId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export async function appendWebhookLog(
  provider: WebhookLog["provider"],
  eventType: string,
  sourceReference: string,
): Promise<void> {
  await withDatabase((db) => {
    db.webhookLogs.unshift({
      id: createId("webhook"),
      provider,
      eventType,
      sourceReference,
      receivedAt: new Date().toISOString(),
    });
    db.webhookLogs = db.webhookLogs.slice(0, 400);
  });
}

export async function upsertTicketingIntegration(
  settings: TicketingIntegrationSettings,
): Promise<TicketingIntegrationSettings> {
  return withDatabase((db) => {
    const index = db.ticketingIntegrations.findIndex(
      (item) => item.teamId === settings.teamId,
    );
    if (index === -1) {
      db.ticketingIntegrations.push(settings);
    } else {
      db.ticketingIntegrations[index] = settings;
    }
    return settings;
  });
}

export async function getTicketingIntegrationByTeam(
  teamId: string,
): Promise<TicketingIntegrationSettings | null> {
  const db = await getDatabaseSnapshot();
  return (
    db.ticketingIntegrations.find((item) => item.teamId === teamId) ?? null
  );
}

export async function upsertPurchaseRecord(
  incoming: PurchaseRecord,
): Promise<PurchaseRecord> {
  return withDatabase((db) => {
    const existingIndex = db.purchases.findIndex(
      (item) => item.sourceReference === incoming.sourceReference,
    );
    if (existingIndex === -1) {
      db.purchases.unshift(incoming);
    } else {
      db.purchases[existingIndex] = incoming;
    }
    return incoming;
  });
}

export async function findLatestPaidPurchaseByEmail(
  email: string,
): Promise<PurchaseRecord | null> {
  const normalized = email.toLowerCase();
  const db = await getDatabaseSnapshot();
  const purchase = db.purchases
    .filter((item) => item.email.toLowerCase() === normalized && item.status === "paid")
    .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt))[0];
  return purchase ?? null;
}

export async function createRecoveryRequest(
  request: RecoveryRequest,
): Promise<RecoveryRequest> {
  return withDatabase((db) => {
    db.recoveryRequests.unshift(request);
    return request;
  });
}

export async function updateRecoveryRequest(
  id: string,
  updater: (current: RecoveryRequest) => RecoveryRequest,
): Promise<RecoveryRequest | null> {
  return withDatabase((db) => {
    const index = db.recoveryRequests.findIndex((request) => request.id === id);
    if (index === -1) {
      return null;
    }
    db.recoveryRequests[index] = updater(db.recoveryRequests[index]);
    return db.recoveryRequests[index];
  });
}

export async function listRecoveryRequestsByTeam(
  teamId: string,
): Promise<RecoveryRequest[]> {
  const db = await getDatabaseSnapshot();
  return db.recoveryRequests
    .filter((request) => request.teamId === teamId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
