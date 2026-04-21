import { readJsonFile, writeJsonFile } from "@/lib/file-store";
import type { EntitlementRecord } from "@/lib/types";

const ENTITLEMENTS_FILE = "entitlements.json";

interface EntitlementStore {
  entitlements: Record<string, EntitlementRecord>;
  updatedAt: string;
}

const defaultStore: EntitlementStore = {
  entitlements: {},
  updatedAt: new Date(0).toISOString(),
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function readStore() {
  return readJsonFile<EntitlementStore>(ENTITLEMENTS_FILE, defaultStore);
}

async function writeStore(store: EntitlementStore) {
  await writeJsonFile(ENTITLEMENTS_FILE, store);
}

export async function upsertEntitlement(
  payload: Omit<EntitlementRecord, "updatedAt"> & { updatedAt?: string }
) {
  const store = await readStore();
  const key = normalizeEmail(payload.email);

  const existing = store.entitlements[key];
  const now = payload.updatedAt ?? new Date().toISOString();

  const nextValue: EntitlementRecord = {
    email: key,
    source: payload.source,
    status: payload.status,
    customerId: payload.customerId ?? existing?.customerId,
    lastEventId: payload.lastEventId,
    purchasedAt: existing?.purchasedAt ?? payload.purchasedAt,
    updatedAt: now,
  };

  store.entitlements[key] = nextValue;
  store.updatedAt = now;
  await writeStore(store);

  return nextValue;
}

export async function getEntitlement(email: string) {
  const store = await readStore();
  return store.entitlements[normalizeEmail(email)] ?? null;
}

export async function hasActiveEntitlement(email: string) {
  const entitlement = await getEntitlement(email);
  return entitlement?.status === "active";
}

export async function listEntitlements() {
  const store = await readStore();
  return Object.values(store.entitlements).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}
