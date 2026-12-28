"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { AssessmentResponse } from "@/lib/types";
import {
  createVaultWithPassphrase,
  exportEncryptedBackup,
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
  saveAssessment: (assessment: AssessmentResponse, notes?: string, resolved?: boolean) => Promise<SavedVaultEntry>;
  updateEntry: (entry: SavedVaultEntry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  deleteAllEntries: () => Promise<void>;
  exportBackup: () => Promise<EncryptedBackupBundle>;
  refreshVaultFromStorage: () => Promise<void>;
}

const VaultContext = createContext<VaultContextValue | null>(null);
const AUTOLOCK_PREF_KEY = "cs_vault_autolock";
const LOCK_BROADCAST_KEY = "cs_vault_lock_event";

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<VaultStatus>("NOT_INITIALISED");
  const [entries, setEntries] = useState<SavedVaultEntry[]>([]);
  const [autoLockSeconds, setAutoLockSecondsState] = useState<AutoLockSeconds>(300);
  const [error, setError] = useState<string | null>(null);
  const masterKeyRef = useRef<CryptoKey | null>(null);
  const lockGenerationRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(AUTOLOCK_PREF_KEY) ?? "300");
      if (saved === 0 || saved === 60 || saved === 300 || saved === 900) {
        setAutoLockSecondsState(saved);
      }
    } catch {
      // ignore
    }
    loadVaultMeta()
      .then((meta) => setStatus(meta ? "LOCKED" : "NOT_INITIALISED"))
      .catch(() => setStatus("ERROR"));
  }, []);

  const performLocalLock = useCallback((broadcast = true) => {
    lockGenerationRef.current += 1;
    masterKeyRef.current = null;
    setEntries([]);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (broadcast && typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCK_BROADCAST_KEY, String(Date.now()));
      } catch {
        // ignore
      }
    }
    loadVaultMeta()
      .then((meta) => setStatus(meta ? "LOCKED" : "NOT_INITIALISED"))
      .catch(() => setStatus("LOCKED"));
  }, []);

  const lockVault = useCallback(() => {
    performLocalLock(true);
  }, [performLocalLock]);

  const setAutoLockSeconds = (s: AutoLockSeconds) => {
    setAutoLockSecondsState(s);
    try {
      localStorage.setItem(AUTOLOCK_PREF_KEY, String(s));
    } catch {
      // ignore
    }
  };

  // Cross-tab lock listener
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCK_BROADCAST_KEY) {
        performLocalLock(false);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [performLocalLock]);

  // Genuine inactivity + background auto-lock
  useEffect(() => {
    if (status !== "UNLOCKED") return;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (autoLockSeconds > 0) {
        timerRef.current = setTimeout(() => performLocalLock(true), autoLockSeconds * 1000);
      }
    };

    resetTimer();
    const events = ["keydown", "pointerdown", "touchstart"] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    const onVisibility = () => {
      if (document.hidden && autoLockSeconds === 0) {
        performLocalLock(true);
      }
    };
    const onPageHide = () => {
      if (autoLockSeconds === 0) performLocalLock(false);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [status, autoLockSeconds, performLocalLock]);

  const createVault = async (passphrase: string) => {
    setError(null);
    const gen = lockGenerationRef.current;
    const { masterKey, recoveryKey } = await createVaultWithPassphrase(passphrase);
    if (gen !== lockGenerationRef.current) return recoveryKey;
    masterKeyRef.current = masterKey;
    setEntries([]);
    setStatus("UNLOCKED");
    return recoveryKey;
  };

  const unlockVault = async (passphrase: string) => {
    setError(null);
    const gen = lockGenerationRef.current;
    const key = await unlockVaultWithPassphrase(passphrase);
    const loaded = await loadAndDecryptVaultEntries(key);
    // Prevent async unlock from reintroducing decrypted data if locked mid-flight
    if (gen !== lockGenerationRef.current) return;
    masterKeyRef.current = key;
    setEntries(loaded);
    setStatus("UNLOCKED");
  };

  const recoverVault = async (recoveryKey: string, newPassphrase: string) => {
    setError(null);
    const gen = lockGenerationRef.current;
    const { masterKey } = await recoverVaultWithRecoveryKey(recoveryKey, newPassphrase);
    const loaded = await loadAndDecryptVaultEntries(masterKey);
    if (gen !== lockGenerationRef.current) return;
    masterKeyRef.current = masterKey;
    setEntries(loaded);
    setStatus("UNLOCKED");
  };

  const saveAssessment = async (assessment: AssessmentResponse, notes = "", resolved = false) => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    const gen = lockGenerationRef.current;
    const saved = await saveAssessmentToVault(masterKeyRef.current, assessment, notes, resolved);
    if (gen === lockGenerationRef.current) {
      setEntries((prev) => [saved, ...prev.filter((e) => e.id !== saved.id)]);
    }
    return saved;
  };

  const updateEntry = async (entry: SavedVaultEntry) => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    const gen = lockGenerationRef.current;
    await updateVaultEntry(masterKeyRef.current, entry);
    if (gen === lockGenerationRef.current) {
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
    }
  };

  const deleteEntry = async (id: string) => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    await removeVaultEntry(masterKeyRef.current, id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const deleteAllEntries = async () => {
    if (!masterKeyRef.current) throw new Error("Vault is locked.");
    await wipeAllVaultEntries(masterKeyRef.current);
    setEntries([]);
  };

  const refreshVaultFromStorage = async () => {
    performLocalLock(true);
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
        refreshVaultFromStorage,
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
