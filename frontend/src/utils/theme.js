
// Shared light/dark/pink theme helpers.
// Each account saves its own theme in localStorage.

const THEMES = ["light", "dark", "pink"];
const DEFAULT_THEME = "light";

// Give every account its own storage key.
function getThemeKey(userId) {
  return `spotscout-theme-${userId}`;
}

// Load the theme belonging to the logged-in account.
export function getSavedTheme(userId) {
  if (userId == null) return DEFAULT_THEME;

  try {
    const saved = localStorage.getItem(getThemeKey(userId));
    return THEMES.includes(saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

// Apply a theme and save it for the logged-in account.
export function applyTheme(theme, userId) {
  const selectedTheme = THEMES.includes(theme)
    ? theme
    : DEFAULT_THEME;

  document.documentElement.dataset.theme = selectedTheme;

  // Don't save a shared theme while logged out.
  if (userId == null) return;

  try {
    localStorage.setItem(getThemeKey(userId), selectedTheme);
  } catch {
    // Theme still applies even if storage is unavailable.
  }
}
