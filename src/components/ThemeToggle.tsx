"use client";

import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    if (isDark) {
      root.classList.remove("dark");
      try {
        localStorage.setItem("techstore-theme", "light");
      } catch {}
    } else {
      root.classList.add("dark");
      try {
        localStorage.setItem("techstore-theme", "dark");
      } catch {}
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Ubah Tema Gelap / Terang"
      aria-label="Ubah Tema Gelap / Terang"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white ${className}`}
    >
      <Moon className="h-4 w-4 dark:hidden" />
      <Sun className="hidden h-4 w-4 dark:block text-amber-400" />
    </button>
  );
}
