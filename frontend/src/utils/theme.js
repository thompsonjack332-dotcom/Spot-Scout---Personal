// Shared light/dark theme helpers.
// The chosen theme is saved in localStorage so it survives page changes and reloads,
// and is applied as data-theme on <html> so every page's CSS can react to it.

const STORAGE_KEY = "spotscout-theme";

export function getSavedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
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
