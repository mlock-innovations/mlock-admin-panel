export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'mlock-admin-theme';
export const DEFAULT_THEME: Theme = 'dark';

export function parseTheme(value: string | null | undefined): Theme {
  return value === 'light' ? 'light' : 'dark';
}

// Runs in <head> before the first paint so the saved theme is applied with no flash.
// Anything other than a stored "light" (missing, garbage, storage blocked) means dark.
export const THEME_INIT_SCRIPT = `(function(){var c=document.documentElement.classList;try{if(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})==="light"){c.remove("dark");}else{c.add("dark");}}catch(e){c.add("dark");}})();`;

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage is blocked (private window or policy): the choice lasts for this visit only.
  }
}
