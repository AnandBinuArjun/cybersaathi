"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AssessmentResponse } from "@/lib/types";
import {
  createVaultWithPassphrase,
  exportEncryptedBackup,
  importEncryptedBackup,
  loadAndDecryptVaultEntries,
  loadVaultMeta,
  recoverVaultWithRecoveryKey,
  removeVaultEntry,
  saveAssessmentToVault,
  unlockVaultWithPassphrase,
  updateVaultEntry,
  wipeAllVaultEntries,
  type AutoLockSeconds,
  type EncryptedBackupBundle,
  type SavedVaultEntry,
  type VaultStatus,
} from "./vaultService";

interface VaultContextValue {
  status: VaultStatus;
  entries: SavedVaultEntry[];
  autoLockSeconds: AutoLockSeconds;
  error: string | null;
  setAutoLockSeconds: (s: AutoLockSeconds) => void;
  createVault: (passphrase: string) => Promise<string>;
  unlockVault: (passphrase: string) => Promise<void>;
  recoverVault: (recoveryKey: string, newPassphrase: string) => Promise<void>;
  lockVault: () => void;
  saveAssessment: (assessment: AssessmentResponse, notes?: string) => Promise<SavedVaultEntry>;
  updateEntry: (entry: SavedVaultEntry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  deleteAllEntries: () => Promise<void>;
  exportBackup: () => Promise<EncryptedBackupBundle>;
  importBackup: (bundle: EncryptedBackupBundle) => Promise<void>;
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<VaultStatus>("NOT_INITIALISED");
  const [entries, setEntries] = useState<SavedVaultEntry[]>([]);
  const [autoLockSeconds, setAutoLockSeconds] = useState<AutoLockSeconds>(300);
  const [error, setError] = useState<string | null>(null);
  const masterKeyRef = useRef<CryptoKey | null>(null);

  useEffect(() => {
    loadVaultMeta()
      .then((meta) => {
        setStatus(meta ? "LOCKED" : "NOT_INITIALISED");
      })
      .catch(() => setStatus("ERROR"));
  }, []);

  const lockVault = useCallback(() => {
    masterKeyRef.current = null;
    setEntries([]);
    loadVaultMeta()
      .then((meta) => setStatus(meta ? "LOCKED" : "NOT_INITIALISED"))
      .catch(() => setStatus("LOCKED"));
  }, []);

  // Auto-lock on backgrounding or inactivity timeout
  useEffect(() => {
    if (status !== "UNLOCKED") return;
    const onVisibility = () => {
      if (document.hidden && autoLockSeconds === 0) {
        lockVault();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (autoLockSeconds > 0) {
      timer = setTimeout(() => lockVault(), autoLockSeconds * 1000);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) clearTimeout(timer);
    };
  }, [status, autoLockSeconds, lockVault]);

  const createVault = async (passphrase: string) => {
    setError(null);
    const { masterKey, recoveryKey } = await createVaultWithPassphrase(passphrase);
    masterKeyRef.current = masterKey;
    setEntries([]);
    setStatus("UNLOCKED");
    return recoveryKey;
  };

  const unlockVault = async (passphrase: string) => {
    setError(null);
    const key = await unlockVaultWithPassphrase(passphrase);
    masterKeyRef.current = key;
    const loaded = await loadAndDecryptVaultEntries(key);
    setEntries(loaded);
    setStatus("UNLOCKED");
  };

  const recoverVault = async (recoveryKey: string, newPassphrase: string) => {
    setError(null);
    const { masterKey } = await recoverVaultWithRecoveryKey(recoveryKey, newPassphrase);
    masterKeyRef.current = masterKey;
    const loaded = await loadAndDecryptVaultEntries(masterKey);
    setEntries(loaded);
    setStatus("UNLOCKED");
  };

  const saveAssessment = async (assessment: AssessmentResponse, notes = "") => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    const saved = await saveAssessmentToVault(masterKeyRef.current, assessment, notes);
    setEntries((prev) => [saved, ...prev.filter((e) => e.id !== saved.id)]);
    return saved;
  };

  const updateEntry = async (entry: SavedVaultEntry) => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    await updateVaultEntry(masterKeyRef.current, entry);
    setEntries((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
  };

  const deleteEntry = async (id: string) => {
    await removeVaultEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const deleteAllEntries = async () => {
    await wipeAllVaultEntries();
    setEntries([]);
  };

  const importBackup = async (bundle: EncryptedBackupBundle) => {
    await importEncryptedBackup(bundle);
    masterKeyRef.current = null;
    setEntries([]);
    setStatus("LOCKED");
  };

  return (
    <VaultContext.Provider
      value={{
        status,
        entries,
        autoLockSeconds,
        error,
        setAutoLockSeconds,
        createVault,
        unlockVault,
        recoverVault,
        lockVault,
        saveAssessment,
        updateEntry,
        deleteEntry,
        deleteAllEntries,
        exportBackup: exportEncryptedBackup,
        importBackup,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error("useVault must be used within VaultProvider");
  return ctx;
}
