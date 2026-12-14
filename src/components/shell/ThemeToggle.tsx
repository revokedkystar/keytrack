"use client";

import { useSyncExternalStore } from "react";
import { THEME_COOKIE, THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

const CHANGE_EVENT = "kt-theme-change";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const LABELS: Record<ThemePreference, string> = { system: "Auto", light: "Light", dark: "Dark" };

function readPreference(): ThemePreference {
  const value = document.documentElement.dataset.themePreference;
  return THEME_PREFERENCES.find((preference) => preference === value) ?? "system";
}

function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference !== "system") return preference;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function applyPreference(preference: ThemePreference): void {
  const root = document.documentElement;
  root.dataset.themePreference = preference;
  root.dataset.theme = resolveTheme(preference);
  document.cookie = `${THEME_COOKIE}=${preference}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const onSystemChange = (): void => {
    if (readPreference() === "system") applyPreference("system");
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    media.removeEventListener("change", onSystemChange);
  };
}

/** System, light or dark. Stored in a cookie that the inline head script reads before first paint. */
export function ThemeToggle(): React.ReactElement {
  const preference = useSyncExternalStore(subscribe, readPreference, () => "system" as const);
  return (
    <SegmentedControl
      label="Appearance"
      className="w-full [&>label]:flex-1"
      value={preference}
      onChange={applyPreference}
      options={THEME_PREFERENCES.map((value) => ({ value, label: LABELS[value] }))}
    />
  );
}
