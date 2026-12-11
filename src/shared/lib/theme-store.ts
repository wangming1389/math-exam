"use client";
import { THEME_STORAGE_KEY } from "./theme-config";

export type Theme = "light" | "dark";
const CHANGE_EVENT = "math-theme-change";
function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* The current tab still works without storage. */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
/** Follow explicit choices, other tabs, and the system when no preference is saved. */
export function subscribeToTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const followPreference = () => {
    document.documentElement.dataset.theme = savedTheme() ?? (media.matches ? "dark" : "light");
    onChange();
  };
  const onSystemChange = () => {
    if (!savedTheme()) followPreference();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) followPreference();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onSystemChange);
  };
}
export const serverTheme = (): Theme => "light";
