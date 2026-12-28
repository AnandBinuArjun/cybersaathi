import type { VaultMeta } from "../vault/vaultService";
import type { EncryptedEnvelopeV1 } from "@/lib/crypto/vaultCrypto";

export interface EncryptedVaultRecord {
  id: string;
  created_at: string;
  envelope: EncryptedEnvelopeV1;
}


const META_DB = "cs_vault_meta_db";
const META_STORE = "meta";
const META_KEY = "primary";


function openMetaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(META_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(META_STORE)) {
        req.result.createObjectStore(META_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readLegacyMeta(): Promise<VaultMeta | null> {
  const db = await openMetaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, "readonly");
    db.close();
    const req = tx.objectStore(META_STORE).get(META_KEY);
    tx.oncomplete = () => resolve(req.result ?? null);
    tx.onabort = () => reject(tx.error);
    req.onerror = () => reject(req.error);
  });
}


interface State {
  meta: VaultMeta | null;
  revision: number;
}

let initialized = false;
async function openVaultDb(): Promise<IDBDatabase> {
  // Read outside the upgrade transaction. Only the tab winning the upgrade imports it.
  const legacy = initialized ? null : await readLegacyMeta();
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("cs_encrypted_vault", 3);
    let blocked = false;
    req.onblocked = () => {
      blocked = true;
      reject(new Error("Close older CyberSaathi tabs and retry."));
    };
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("records")) db.createObjectStore("records", { keyPath: "id" });
      if (!db.objectStoreNames.contains("vault_namespaces")) db.createObjectStore("vault_namespaces", { keyPath: "ns" });
      db.createObjectStore("state").add({ meta: legacy, revision: 0 }, "active");
    };
    req.onsuccess = () => {
      initialized = true;
      if (blocked) return req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}

interface Snapshot extends State {
  records: EncryptedVaultRecord[];
}

// Keep every read and dependent write inside the same transaction. Throwing
// synchronously after clear() must also cancel all previously queued requests.
async function transact(
  includeRecords: boolean,
  mutate?: (snapshot: Snapshot, records: IDBObjectStore, namespaces: IDBObjectStore) => void
): Promise<Snapshot> {
  const db = await openVaultDb();
  try {
    return await new Promise<Snapshot>((resolve, reject) => {
      const tx = db.transaction(["state", "records", "vault_namespaces"], mutate ? "readwrite" : "readonly");
      const states = tx.objectStore("state");
      const records = tx.objectStore("records");
      const rows = includeRecords ? records.getAll() : null;
      const current = states.get("active");
      let snapshot: Snapshot;
      let failure: unknown;
      tx.oncomplete = () => resolve(snapshot);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Vault transaction aborted."));
      current.onsuccess = () => {
        try {
          if (!current.result) throw new Error("Missing vault state.");
          snapshot = { ...current.result, records: rows?.result ?? [] };
          if (mutate) {
            mutate(snapshot, records, tx.objectStore("vault_namespaces"));
            states.put({ meta: snapshot.meta, revision: snapshot.revision + 1 }, "active");
          }
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

export const readVault = (includeRecords = false) => transact(includeRecords);

export async function changeMeta(meta: VaultMeta, expected: VaultMeta | null, creating: boolean) {
  await transact(creating, (state) => {
    if (state.meta?.passphraseWrappedMck.ciphertext !== expected?.passphraseWrappedMck.ciphertext ||
        (creating && state.records.length)) throw new Error("Vault changed or contains saved records.");
    state.meta = meta;
  });
}

export async function changeRecords(expectedKey: string, change: EncryptedVaultRecord | string | null) {
  await transact(false, (state, records, namespaces) => {
    if (state.meta?.passphraseWrappedMck.ciphertext !== expectedKey) throw new Error("Unlock the updated vault.");
    if (change === null) {
      records.clear();
      namespaces.clear();
    } else if (typeof change === "string") {
      records.delete(change);
    } else {
      records.put(change);
    }
  });
}

export async function restoreVault(revision: number, meta: VaultMeta, next: EncryptedVaultRecord[]) {
  await transact(true, (state, records, namespaces) => {
    if (state.revision !== revision) throw new Error("Vault changed during preview.");
    if (!state.meta && state.records.length) throw new Error("Cannot replace records without metadata.");
    if (state.meta) {
      namespaces.put({ ns: "rollback", meta: state.meta, records: state.records, updatedAt: new Date().toISOString() });
    }
    namespaces.delete("staging");
    records.clear();
    for (const row of next) records.add(row);
    state.meta = meta;
  });
}

export async function previousVault(): Promise<{ meta: VaultMeta; records: EncryptedVaultRecord[]; updatedAt: string } | null> {
  const db = await openVaultDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("vault_namespaces");
      const req = tx.objectStore("vault_namespaces").get("rollback");
      tx.oncomplete = () => resolve(req.result ?? null);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
