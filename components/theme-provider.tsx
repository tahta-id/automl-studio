"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  PORTFOLIO_THEME_STORAGE_KEY,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemeMode,
} from "@/lib/theme";

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  mounted: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readThemeMode(key: string): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(key);
    return value === "light" || value === "dark" || value === "system" ? value : null;
  } catch {
    return null;
  }
}

function readStoredMode(): ThemeMode {
  if (typeof window === "undefined") return "system";
  return readThemeMode(PORTFOLIO_THEME_STORAGE_KEY) ?? readThemeMode(THEME_STORAGE_KEY) ?? "system";
}

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getSystemThemeSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(mode: ThemeMode, resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = mode;
  root.dataset.resolvedTheme = resolved;
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#0C0F16" : "#F7F8FC");
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Render awal sama server & client untuk hindari hydration mismatch; inline script sudah set class.
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [mounted, setMounted] = useState(false);
  const systemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    () => false,
  );

  const systemTheme: ResolvedTheme = systemDark ? "dark" : "light";
  const resolvedTheme: ResolvedTheme =
    mode === "system" ? systemTheme : mode === "dark" ? "dark" : "light";

  useEffect(() => {
    setModeState(readStoredMode());
    setMounted(true);
  }, []);

  useEffect(() => {
    function syncStoredMode(event: StorageEvent) {
      if (event.key !== PORTFOLIO_THEME_STORAGE_KEY && event.key !== THEME_STORAGE_KEY) return;
      setModeState(readStoredMode());
    }

    window.addEventListener("storage", syncStoredMode);
    return () => window.removeEventListener("storage", syncStoredMode);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyTheme(mode, resolvedTheme);
  }, [mounted, mode, resolvedTheme]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.localStorage.setItem(PORTFOLIO_THEME_STORAGE_KEY, next);
    } catch {
      /* storage can be unavailable; ignore */
    }
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolvedTheme, systemTheme, mounted, setMode }),
    [mode, resolvedTheme, systemTheme, mounted, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme harus dipakai di dalam ThemeProvider");
  return context;
}
