"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemePreference = "dark" | "light" | "system";

interface ThemeCtx {
  preference: ThemePreference;
  resolvedTheme: "dark" | "light";
  setPreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeCtx>({
  preference: "dark",
  resolvedTheme: "dark",
  setPreference: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const stored = (localStorage.getItem("cs_theme") as ThemePreference | null) || "dark";
    setPreferenceState(stored);
  }, []);

  useEffect(() => {
    const apply = (pref: ThemePreference) => {
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const resolved = pref === "system" ? (systemDark ? "dark" : "light") : pref;
      setResolvedTheme(resolved);
      document.documentElement.setAttribute("data-theme", resolved);
    };

    apply(preference);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      if (preference === "system") apply("system");
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [preference]);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    localStorage.setItem("cs_theme", pref);
  };

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
