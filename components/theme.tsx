"use client";
import { Moon, Sun } from "@phosphor-icons/react/dist/ssr";

/** Switches between light and dark. Until it's used, the site follows the device. The choice is a cookie, so the server draws the right one. */
export function ThemeToggle() {
  const flip = () => {
    const root = document.documentElement;
    const next = (root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button type="button" className="theme" aria-label="Switch between light and dark" title="Switch between light and dark" onClick={(e) => { e.stopPropagation(); flip(); }}>
      <Moon className="theme-moon" weight="fill" aria-hidden /><Sun className="theme-sun" weight="fill" aria-hidden />
    </button>
  );
}
