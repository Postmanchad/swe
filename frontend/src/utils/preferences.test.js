import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ACCENTS,
  DEFAULT_PREFERENCES,
  STORAGE_KEY,
  accentCssVars,
  applyPreferences,
  contrastRatio,
  loadPreferences,
  mixColors,
  resolveMode,
  sanitizePreferences,
  savePreferences,
  weekdayNames,
} from './preferences';

// ---- read the real colors out of index.css so these tests fail if the stylesheet drifts ----
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const block = (re) => (css.match(re) || [, ''])[1];
const parse = (text) => Object.fromEntries([...text.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const LIGHT = parse(block(/@theme\s*\{([^}]*)\}/));
const DARK = { ...LIGHT, ...parse(block(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/)) };

// Fails with the actual number in the message, e.g. "muted on canvas 4.36".
const atLeast = (label, a, b, min = 4.5) => {
  const ratio = contrastRatio(a, b);
  expect(ratio >= min ? 'ok' : `${label} ${ratio.toFixed(2)}`).toBe('ok');
};

function fakeStorage(initial) {
  const data = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v), data };
}

describe('sanitizePreferences', () => {
  it('fills in defaults for missing or junk input', () => {
    expect(sanitizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences('dark')).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences({ mode: 'neon', accent: 'pink', weekStartsOn: 3, defaultView: 'decade' })).toEqual(DEFAULT_PREFERENCES);
  });

  it('keeps valid choices and drops unknown fields', () => {
    expect(sanitizePreferences({ mode: 'dark', accent: 'teal', weekStartsOn: 1, defaultView: 'week', extra: 1 })).toEqual({
      mode: 'dark',
      accent: 'teal',
      weekStartsOn: 1,
      defaultView: 'week',
    });
  });
});

describe('loading and saving', () => {
  it('round-trips through storage', () => {
    const storage = fakeStorage();
    const prefs = { mode: 'system', accent: 'violet', weekStartsOn: 1, defaultView: 'day' };
    expect(savePreferences(storage, prefs)).toBe(true);
    expect(loadPreferences(storage)).toEqual(prefs);
  });

  it('falls back to the defaults for empty, corrupt or missing storage', () => {
    expect(loadPreferences(fakeStorage())).toEqual(DEFAULT_PREFERENCES);
    expect(loadPreferences(fakeStorage('{not json'))).toEqual(DEFAULT_PREFERENCES);
    expect(loadPreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });

  it('survives storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadPreferences(broken)).toEqual(DEFAULT_PREFERENCES);
    expect(savePreferences(broken, DEFAULT_PREFERENCES)).toBe(false);
  });
});

describe('resolveMode', () => {
  it('follows the device only when set to system', () => {
    expect(resolveMode('light', true)).toBe('light');
    expect(resolveMode('dark', false)).toBe('dark');
    expect(resolveMode('system', true)).toBe('dark');
    expect(resolveMode('system', false)).toBe('light');
  });
});

describe('color helpers', () => {
  it('mixColors blends two colors', () => {
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColors('#ff0000', '#ffffff', 1)).toBe('#ff0000');
    expect(mixColors('#ff0000', '#ffffff', 0)).toBe('#ffffff');
  });

  it('contrastRatio matches the known extremes', () => {
    expect(Math.round(contrastRatio('#000000', '#ffffff'))).toBe(21);
    expect(contrastRatio('#336699', '#336699')).toBe(1);
  });
});

describe('accentCssVars and applyPreferences', () => {
  it('uses the lighter text shade only in dark mode', () => {
    const light = accentCssVars('teal', 'light');
    const dark = accentCssVars('teal', 'dark');
    expect(light['--color-accent']).toBe('#0d7a6e');
    expect(light['--color-accent-text']).toBe('#0d7a6e');
    expect(dark['--color-accent']).toBe('#0d7a6e');
    expect(dark['--color-accent-text']).toBe('#5dd6c6');
    expect(light['--color-accent-soft'] === dark['--color-accent-soft']).toBe(false);
  });

  it('falls back to the first accent for an unknown id', () => {
    expect(accentCssVars('pink', 'light')['--color-accent']).toBe(ACCENTS[0].fill);
  });

  it('sets data-theme and the accent variables on the root element', () => {
    const set = {};
    const root = { dataset: {}, style: { setProperty: (k, v) => (set[k] = v) } };
    expect(applyPreferences(root, { ...DEFAULT_PREFERENCES, mode: 'system', accent: 'rose' }, true)).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
    expect(set['--color-accent']).toBe('#c13651');
    expect(set['--color-accent-text']).toBe('#ff94a8');
  });
});

describe('weekdayNames', () => {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  it('starts on Sunday or Monday', () => {
    expect(weekdayNames(0, names)).toEqual(names);
    expect(weekdayNames(1, names)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });
});

describe('the stylesheet', () => {
  it('has a dark override for every surface and text color', () => {
    const dark = parse(block(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/));
    for (const name of ['canvas', 'surface', 'ink', 'muted', 'line', 'danger']) {
      expect(name in dark ? 'ok' : `missing dark ${name}`).toBe('ok');
    }
  });
});

describe('readable colors (WCAG AA, 4.5 to 1 for text)', () => {
  it('light theme text is readable on the page and on cards', () => {
    atLeast('ink on canvas', LIGHT.ink, LIGHT.canvas);
    atLeast('muted on canvas', LIGHT.muted, LIGHT.canvas);
    atLeast('muted on surface', LIGHT.muted, LIGHT.surface);
    atLeast('danger on surface', LIGHT.danger, LIGHT.surface);
    atLeast('danger on canvas', LIGHT.danger, LIGHT.canvas);
  });

  it('dark theme text is readable on the page and on cards', () => {
    for (const [name, bg] of [['canvas', DARK.canvas], ['surface', DARK.surface]]) {
      atLeast(`ink on ${name}`, DARK.ink, bg);
      atLeast(`muted on ${name}`, DARK.muted, bg);
      atLeast(`danger on ${name}`, DARK.danger, bg);
    }
  });

  it('every accent works for white-on-color buttons and as text in the light theme', () => {
    for (const a of ACCENTS) {
      atLeast(`${a.id} white on fill`, '#ffffff', a.fill);
      atLeast(`${a.id} fill on canvas`, a.fill, LIGHT.canvas);
      atLeast(`${a.id} fill on surface`, a.fill, LIGHT.surface);
    }
  });

  it('every accent text shade is readable on the dark theme', () => {
    for (const a of ACCENTS) {
      atLeast(`${a.id} text on dark canvas`, a.textDark, DARK.canvas);
      atLeast(`${a.id} text on dark surface`, a.textDark, DARK.surface);
    }
  });

  it('body text stays readable on the tinted hover background in both themes', () => {
    for (const a of ACCENTS) {
      atLeast(`${a.id} ink on light soft`, LIGHT.ink, accentCssVars(a.id, 'light')['--color-accent-soft']);
      atLeast(`${a.id} ink on dark soft`, DARK.ink, accentCssVars(a.id, 'dark')['--color-accent-soft']);
    }
  });
});
