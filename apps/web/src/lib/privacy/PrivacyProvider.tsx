"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  DEFAULT_PROCESSING_MODE,
  MODE_CAPABILITIES,
  type ModeCapabilities,
  type ProcessingMode,
} from "./processingModes";
import { isLocalOnlyBuild, readProcessingMode, writeProcessingMode } from "./privacyPolicy";

interface PrivacyContextValue {
  mode: ProcessingMode;
  capabilities: ModeCapabilities;
  setMode: (next: ProcessingMode) => void;
}

const PrivacyContext = createContext<PrivacyContextValue>({
  mode: DEFAULT_PROCESSING_MODE,
  capabilities: MODE_CAPABILITIES.PRIVATE,
  setMode: () => {},
});

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ProcessingMode>(DEFAULT_PROCESSING_MODE);

  useEffect(() => {
    setModeState(readProcessingMode());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "cs_processing_mode") {
        setModeState(readProcessingMode());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setMode = (next: ProcessingMode) => {
    if (isLocalOnlyBuild() || (process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase" && next === "CLOUD_ASSISTED")) return;
    setModeState(next);
    writeProcessingMode(next);
  };

  return (
    <PrivacyContext.Provider
      value={{
        mode,
        capabilities: process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase"
          ? { ...MODE_CAPABILITIES.PRIVATE, cloudSync: mode === "BALANCED" }
          : isLocalOnlyBuild() ? MODE_CAPABILITIES.PRIVATE : MODE_CAPABILITIES[mode],
        setMode,
      }}
    >
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
