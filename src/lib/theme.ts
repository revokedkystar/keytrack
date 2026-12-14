export const THEME_COOKIE = "kt-theme";

export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/**
 * Runs in <head> before first paint so the stored theme never flashes. Kept as a string because it
 * must execute synchronously before React hydrates, and reading the cookie on the server would make
 * the root layout dynamic under Cache Components.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/);var p=m?m[1]:"system";var t=p==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;document.documentElement.dataset.theme=t;document.documentElement.dataset.themePreference=p;}catch(e){}})();`;
