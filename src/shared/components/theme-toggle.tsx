"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { currentTheme, serverTheme, setTheme, subscribeToTheme } from "@/shared/lib/theme-store";

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, currentTheme, serverTheme);
  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-label="Giao diện tối"
      aria-checked={theme === "dark"}
      title={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <Moon className="theme-moon" size={18} aria-hidden="true" />
      <Sun className="theme-sun" size={18} aria-hidden="true" />
    </button>
  );
}
