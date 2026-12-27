import type { EncryptedEnvelopeV1 } from "@/lib/crypto/vaultCrypto";

export interface EncryptedVaultRecord {
  id: string;
  created_at: string;
  envelope: EncryptedEnvelopeV1;
}

const DB_NAME = "cs_encrypted_vault";
const DB_VERSION = 2;
const STORE_NAME = "records";
const NS_STORE = "vault_namespaces";

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(NS_STORE)) {
        db.createObjectStore(NS_STORE, { keyPath: "ns" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveEncryptedRecord(record: EncryptedVaultRecord): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listEncryptedRecords(): Promise<EncryptedVaultRecord[]> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as EncryptedVaultRecord[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteEncryptedRecord(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllEncryptedRecords(): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface NamespaceSnapshot {
  ns: "staging" | "rollback";
  meta: unknown;
  records: EncryptedVaultRecord[];
  updatedAt: string;
}

export async function writeNamespaceSnapshot(snap: NamespaceSnapshot): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NS_STORE, "readwrite");
    tx.objectStore(NS_STORE).put(snap);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function readNamespaceSnapshot(ns: "staging" | "rollback"): Promise<NamespaceSnapshot | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NS_STORE, "readonly");
    const req = tx.objectStore(NS_STORE).get(ns);
    req.onsuccess = () => resolve((req.result as NamespaceSnapshot) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function atomicSwapRecords(
  newRecords: EncryptedVaultRecord[],
  rollbackSnapshot: NamespaceSnapshot | null
): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, NS_STORE], "readwrite");
    const recStore = tx.objectStore(STORE_NAME);
    const nsStore = tx.objectStore(NS_STORE);

    if (rollbackSnapshot) {
      nsStore.put(rollbackSnapshot);
    }
    recStore.clear();
    for (const r of newRecords) {
      recStore.put(r);
    }
    nsStore.delete("staging");

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted."));
  });
}
