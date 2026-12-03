import { useEffect, useState } from "react";

const STORAGE_KEY = "conclude.theme";
const EVENT = "conclude:theme";
export const THEMES = ["dark", "light"];
export const DEFAULT_THEME = "dark";

export function getTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage unavailable: the choice lasts for this page view only.
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(EVENT));
}

/** Call once before the first render so the saved theme applies immediately. */
export function initTheme() {
  applyTheme(getTheme());
}

/** Returns [theme, setTheme] and stays in sync across components. */
export function useTheme() {
  const [theme, setLocalTheme] = useState(getTheme);

  useEffect(() => {
    const sync = () => setLocalTheme(getTheme());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  return [theme, setTheme];
}
