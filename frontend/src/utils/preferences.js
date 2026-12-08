// User preferences: light/dark theme, accent color and calendar options.
// These are pure helpers; preferences/PreferencesProvider.jsx does the browser work (storage, <html> attributes).

export const STORAGE_KEY = 'simplroutine:preferences:v1';

export const MODES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];
export const WEEK_STARTS = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
];
export const DEFAULT_VIEWS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'year', label: 'Year' },
];

// fill: for buttons and selected states (white text sits on it, and it is readable as text on the light theme).
// textDark: a lighter shade of the same color, used for text on the dark theme.
export const ACCENTS = [
  { id: 'cobalt', label: 'Cobalt', fill: '#3a5bdb', textDark: '#9db0ff' },
  { id: 'teal', label: 'Teal', fill: '#0d7a6e', textDark: '#5dd6c6' },
  { id: 'violet', label: 'Violet', fill: '#7352d9', textDark: '#b9a4ff' },
  { id: 'rose', label: 'Rose', fill: '#c13651', textDark: '#ff94a8' },
  { id: 'amber', label: 'Amber', fill: '#9a5800', textDark: '#f2b84b' },
  { id: 'slate', label: 'Slate', fill: '#4b5a78', textDark: '#aab8d6' },
];

export const DEFAULT_PREFERENCES = { mode: 'light', accent: 'cobalt', weekStartsOn: 0, defaultView: 'month' };

// Surface colors the accent tint is mixed into (they match src/index.css).
const SURFACE = { light: '#ffffff', dark: '#172036' };

const isOption = (list, value) => list.some((o) => o.value === value);

// Turns anything (including junk read back from storage) into a complete, valid preferences object.
export function sanitizePreferences(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_PREFERENCES;
  return {
    mode: isOption(MODES, r.mode) ? r.mode : d.mode,
    accent: ACCENTS.some((a) => a.id === r.accent) ? r.accent : d.accent,
    weekStartsOn: isOption(WEEK_STARTS, r.weekStartsOn) ? r.weekStartsOn : d.weekStartsOn,
    defaultView: isOption(DEFAULT_VIEWS, r.defaultView) ? r.defaultView : d.defaultView,
  };
}

// `storage` is anything with getItem/setItem (window.localStorage in the app). Never throws.
export function loadPreferences(storage) {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    return sanitizePreferences(text ? JSON.parse(text) : null);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(storage, prefs) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false; // private browsing or a full disk: the settings just will not persist
  }
}

export function getBrowserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function systemPrefersDark() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

// 'light' | 'dark' | 'system' -> 'light' | 'dark'
export const resolveMode = (mode, systemDark) => (mode === 'dark' || (mode === 'system' && systemDark) ? 'dark' : 'light');

// ---- color math ----

function channels(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// amount of `a` blended into `b`: 1 gives a, 0 gives b.
export function mixColors(a, b, amount) {
  const ca = channels(a);
  const cb = channels(b);
  const out = ca.map((v, i) => Math.round(v * amount + cb[i] * (1 - amount)));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio, 1 to 21. Body text needs at least 4.5.
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- applying ----

// The CSS custom properties that recolor the whole app for one accent.
export function accentCssVars(accentId, resolved) {
  const accent = ACCENTS.find((a) => a.id === accentId) ?? ACCENTS[0];
  const dark = resolved === 'dark';
  return {
    '--color-accent': accent.fill,
    '--color-accent-text': dark ? accent.textDark : accent.fill,
    '--color-accent-soft': mixColors(accent.fill, SURFACE[resolved], dark ? 0.3 : 0.14),
  };
}

// Sets data-theme and the accent variables on <html>. Returns the resolved mode.
export function applyPreferences(root, prefs, systemDark) {
  const resolved = resolveMode(prefs.mode, systemDark);
  root.dataset.theme = resolved;
  for (const [name, value] of Object.entries(accentCssVars(prefs.accent, resolved))) {
    root.style.setProperty(name, value);
  }
  return resolved;
}

// Rotates a Sunday-first list of weekday names so it starts on `weekStartsOn`.
export const weekdayNames = (weekStartsOn, names) => [...names.slice(weekStartsOn), ...names.slice(0, weekStartsOn)];
