import { test, expect } from "@playwright/test";
import { encryptJsonPayload, deriveVaultKey, generateRecoveryKey, generateSalt } from "../src/lib/crypto/vaultCrypto";
import type { EncryptedBackupBundle } from "../src/lib/vault/vaultService";

async function makeSyntheticBackup(passphrase: string): Promise<{ bundle: EncryptedBackupBundle; recoveryKey: string }> {
  const mckRaw = new Uint8Array(32);
  crypto.getRandomValues(mckRaw);
  const recoveryKey = generateRecoveryKey();
  const pSalt = generateSalt(16);
  const rSalt = generateSalt(16);
  const pWrapKey = await deriveVaultKey(passphrase, pSalt, 600_000);
  const rWrapKey = await deriveVaultKey(recoveryKey, rSalt, 600_000);

  let bin = "";
  for (let i = 0; i < mckRaw.length; i++) bin += String.fromCharCode(mckRaw[i]);
  const mckB64 = btoa(bin);

  const passphraseWrappedMck = await encryptJsonPayload(pWrapKey, { mck: mckB64 }, "mck:passphrase");
  const recoveryWrappedMck = await encryptJsonPayload(rWrapKey, { mck: mckB64 }, "mck:recovery");
  const masterKey = await crypto.subtle.importKey("raw", mckRaw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);

  const recEnv = await encryptJsonPayload(masterKey, {
    id: "rec-1",
    saved_at: "2026-12-27T00:00:00Z",
    notes: "test",
    resolved: false,
    assessment: { summary: "Critical warning" },
  }, "record:rec-1");

  const toB64 = (u: Uint8Array) => {
    let s = "";
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  };

  return {
    recoveryKey,
    bundle: {
      format: "cybersaathi-encrypted-backup-v1",
      exportedAt: "2026-12-27T00:00:00Z",
      meta: {
        version: "v1",
        passphraseSaltB64: toB64(pSalt),
        recoverySaltB64: toB64(rSalt),
        passphraseWrappedMck,
        recoveryWrappedMck,
        createdAt: "2026-12-27T00:00:00Z",
      },
      records: [{ id: "rec-1", created_at: "2026-12-27T00:00:00Z", envelope: recEnv }],
    },
  };
}


test("an aborted replacement preserves the old key and records across reload", async ({ page }) => {
  const pass = " synthetic passphrase ";
  const first = (await makeSyntheticBackup(pass)).bundle;
  const second = (await makeSyntheticBackup(pass)).bundle;
  await page.goto("/history");
  const stage = async (backup: EncryptedBackupBundle) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)),
    });
    await page.getByPlaceholder("Enter passphrase or recovery key").fill(pass);
    await page.getByRole("button", { name: "Verify Backup" }).click();
    await page.getByRole("button", { name: "Confirm & Restore Vault" }).click();
  };
  const snapshot = () => page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open("cs_encrypted_vault");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(["records", "state", "vault_namespaces"]);
      const state = tx.objectStore("state").get("active");
      const rows = tx.objectStore("records").getAll();
      const rollback = tx.objectStore("vault_namespaces").get("rollback");
      tx.oncomplete = () => resolve({ ...state.result, rows: rows.result, rollback: rollback.result ?? null });
      db.close();
    };
  }));
  await stage(first);
  await expect(page.getByText(/Restored 1 verified/)).toBeVisible();
  const before = await snapshot();
  expect(before).toMatchObject({ meta: first.meta, rows: first.records, rollback: null });
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      const result = put.apply(this, args);
      if (this.name === "state") {
        IDBObjectStore.prototype.put = put;
        this.transaction.abort();
      }
      return result;
    };
  });
  await stage(second);
  await expect(page.getByText(/Failed to commit/)).toBeVisible();
  await page.reload();
  expect(await snapshot()).toEqual(before);
  await stage(second);
  await expect(page.getByText(/Restored 1 verified/)).toBeVisible();
  expect(await snapshot()).toMatchObject({
    meta: second.meta, rows: second.records,
    rollback: { meta: first.meta, records: first.records },
  });
  await page.getByRole("button", { name: "Recover previous vault" }).click();
  await page.getByPlaceholder("Enter passphrase or recovery key").fill(pass);
  await page.getByRole("button", { name: "Verify Backup" }).click();
  await page.getByRole("button", { name: "Confirm & Restore Vault" }).click();
  await expect(page.getByText(/Restored 1 verified/)).toBeVisible();
  expect(await snapshot()).toMatchObject({ meta: first.meta, rows: first.records });
});

test("v2 metadata migrates once and a concurrent change invalidates a preview", async ({ page }) => {
  const pass = "synthetic migration test";
  const { bundle } = await makeSyntheticBackup(pass);
  await page.goto("/offline/index.html");
  await page.evaluate(async (backup) => {
    function seed(name: string, version: number, write: (db: IDBDatabase) => void) {
      return new Promise<void>((resolve, reject) => {
        const req = indexedDB.open(name, version);
        req.onupgradeneeded = () => write(req.result);
        req.onsuccess = () => { req.result.close(); resolve(); };
        req.onerror = () => reject(req.error);
      });
    }
    await seed("cs_vault_meta_db", 1, db => db.createObjectStore("meta").put(backup.meta, "primary"));
    await seed("cs_encrypted_vault", 2, db => {
      db.createObjectStore("records", { keyPath: "id" }).put(backup.records[0]);
      db.createObjectStore("vault_namespaces", { keyPath: "ns" });
    });
  }, bundle);
  await page.goto("/history");
  await page.locator('input[type="file"]').setInputFiles({
    name: "migration.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByPlaceholder("Enter passphrase or recovery key").fill(pass);
  await page.getByRole("button", { name: "Verify Backup" }).click();
  const confirm = page.getByRole("button", { name: "Confirm & Restore Vault" });
  await expect(confirm).toBeVisible();
  const state = await page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open("cs_encrypted_vault", 3);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(["state", "records"], "readwrite");
      const store = tx.objectStore("state");
      const current = store.get("active");
      const rows = tx.objectStore("records").getAll();
      current.onsuccess = () => store.put({ ...current.result, revision: 1 }, "active");
      tx.oncomplete = () => resolve({ ...current.result, records: rows.result });
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  }));
  expect(state).toEqual({ revision: 0, meta: bundle.meta, records: bundle.records });
  await confirm.click();
  await expect(page.getByText(/Failed to commit/)).toBeVisible();
});
