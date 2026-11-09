// Shared light/dark theme helpers.
// The chosen theme is saved in localStorage so it survives page changes and reloads,
// and is applied as data-theme on <html> so every page's CSS can react to it.

const STORAGE_KEY = "spotscout-theme";
const THEMES = ["light", "dark", "pink"];

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(saved) ? saved : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }
}
