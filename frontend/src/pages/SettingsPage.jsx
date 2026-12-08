import ProgressBar from '../components/ProgressBar';
import { secondaryButton } from '../components/formStyles';
import { usePreferences } from '../preferences/context.js';
import { ACCENTS, DEFAULT_VIEWS, MODES, WEEK_STARTS } from '../utils/preferences';

function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md border border-line bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded px-3 text-sm font-medium ${value === o.value ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Setting({ label, hint, children }) {
  return (
    <div className="py-3">
      <p className="mb-2 text-sm font-medium">{label}</p>
      {children}
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section aria-label={title} className="rounded-lg border border-line bg-surface px-4 py-3">
      <h2 className="mt-1 text-base font-semibold">{title}</h2>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { prefs, update, reset } = usePreferences();

  return (
    <div className="h-full overflow-y-auto px-4 pb-6 sm:px-6">
      <div className="max-w-2xl space-y-4">
        <header className="py-3">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Settings</h1>
          <p className="mt-1 text-sm text-muted">Changes apply right away and are saved on this device.</p>
        </header>

        <Section title="Appearance">
          <Setting label="Theme" hint="System follows your device's light or dark setting.">
            <Segmented label="Theme" options={MODES} value={prefs.mode} onChange={(mode) => update({ mode })} />
          </Setting>

          <Setting label="Accent color">
            <div role="group" aria-label="Accent color" className="flex flex-wrap gap-2">
              {ACCENTS.map((a) => {
                const selected = prefs.accent === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ accent: a.id })}
                    className="flex w-16 flex-col items-center gap-1.5 rounded-lg p-2 hover:bg-accent-soft"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${
                        selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''
                      }`}
                      style={{ backgroundColor: a.fill }}
                      aria-hidden="true"
                    >
                      {selected ? '✓' : ''}
                    </span>
                    <span className="text-xs">{a.label}</span>
                  </button>
                );
              })}
            </div>
          </Setting>

          <Setting label="Preview">
            <div className="rounded-md border border-line bg-canvas p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="h-9 rounded-md bg-accent px-3 text-sm font-medium leading-9 text-white">+ New event</span>
                <span className="rounded bg-accent-soft px-2 py-1 text-sm">Selected</span>
                <span className="text-sm font-medium text-accent-text">Link</span>
                <span className="text-sm text-muted">Muted text</span>
              </div>
              <div className="mt-3">
                <ProgressBar value={60} label="Sample progress" />
              </div>
            </div>
          </Setting>
        </Section>

        <Section title="Calendar">
          <Setting label="Week starts on">
            <Segmented label="Week starts on" options={WEEK_STARTS} value={prefs.weekStartsOn} onChange={(weekStartsOn) => update({ weekStartsOn })} />
          </Setting>
          <Setting label="Open the calendar in" hint="Applies the next time you open the calendar.">
            <Segmented label="Default calendar view" options={DEFAULT_VIEWS} value={prefs.defaultView} onChange={(defaultView) => update({ defaultView })} />
          </Setting>
        </Section>

        <div className="pb-2">
          <button type="button" onClick={reset} className={secondaryButton}>
            Reset to defaults
          </button>
        </div>
      </div>
    </div>
  );
}
