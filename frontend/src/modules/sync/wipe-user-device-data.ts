import type { KeyValueStorage } from "./key-value-storage";

// Un-synced field work must survive logout, so a non-empty (or unreadable) queue is kept.
export async function wipeUserDeviceData(storage: KeyValueStorage, userId: string): Promise<void> {
  const prefix = `${userId}:`;
  const queueKey = `${prefix}sync-queue`;
  const keep = (await hasPendingOperations(storage, queueKey)) ? queueKey : undefined;
  const keys = await storage.keys();
  await Promise.all(
    keys.filter((key) => key.startsWith(prefix) && key !== keep).map((key) => storage.removeItem(key)),
  );
}

async function hasPendingOperations(storage: KeyValueStorage, queueKey: string): Promise<boolean> {
  const raw = await storage.getItem(queueKey);
  if (!raw) return false;
  try {
    const saved: unknown = JSON.parse(raw);
    return !Array.isArray(saved) || saved.length > 0;
  } catch {
    return true;
  }
}
