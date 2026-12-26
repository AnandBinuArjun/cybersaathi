"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "./ThemeProvider";

export function ThemeSwitcher() {
  const { preference, setPreference } = useTheme();
  const options: { id: ThemePreference; label: string; icon: typeof Moon }[] = [
    { id: "dark", label: "Dark theme", icon: Moon },
    { id: "light", label: "Light theme", icon: Sun },
    { id: "system", label: "System theme", icon: Monitor },
  ];

  return (
    <div
      className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1"
      role="group"
      aria-label="Theme preference"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setPreference(opt.id)}
            aria-label={opt.label}
            aria-pressed={active}
            title={opt.label}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 ${
              active
                ? "bg-[var(--surface-interactive)] text-[var(--brand-mint)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
