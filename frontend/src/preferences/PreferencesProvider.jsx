import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PREFERENCES,
  applyPreferences,
  getBrowserStorage,
  loadPreferences,
  resolveMode,
  sanitizePreferences,
  savePreferences,
  systemPrefersDark,
} from '../utils/preferences';
import { PreferencesContext } from './context.js';

// Holds the user's preferences, saves them in this browser, and keeps <html> in sync with them.
export default function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(() => loadPreferences(getBrowserStorage()));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // Follow the device's light/dark setting while the theme is set to "System".
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    applyPreferences(document.documentElement, prefs, systemDark);
  }, [prefs, systemDark]);

  useEffect(() => {
    savePreferences(getBrowserStorage(), prefs);
  }, [prefs]);

  const update = useCallback((patch) => setPrefs((p) => sanitizePreferences({ ...p, ...patch })), []);
  const reset = useCallback(() => setPrefs({ ...DEFAULT_PREFERENCES }), []);

  const value = useMemo(
    () => ({ prefs, resolvedMode: resolveMode(prefs.mode, systemDark), update, reset }),
    [prefs, systemDark, update, reset],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
