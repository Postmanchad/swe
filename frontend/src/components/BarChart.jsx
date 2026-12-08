// A small stacked bar chart drawn with plain HTML, so the app needs no chart library.
// data:   [{ label: 'Nov 8', values: { assignments: 2, tasks: 3 } }, ...]
// series: [{ key: 'assignments', name: 'Assignments', color: 'var(--color-accent)' }, ...]
// The bars are decorative; a hidden table repeats the numbers for screen readers.

const EDGE = 'inset 0 0 0 1px var(--color-accent)';

export default function BarChart({ data, series, label, height = 200 }) {
  const totals = data.map((d) => series.reduce((sum, s) => sum + (d.values[s.key] || 0), 0));
  const max = Math.max(1, ...totals);

  return (
    <figure className="m-0">
      <div className="overflow-x-auto">
        <div aria-hidden="true" className="flex items-stretch gap-2" style={{ height, minWidth: data.length * 44 }}>
          {data.map((d, i) => {
            const total = totals[i];
            return (
              <div key={`${d.label}-${i}`} className="flex min-w-0 flex-1 flex-col">
                <div className="relative mt-5 flex-1 border-b border-line">
                  <div
                    className="absolute bottom-0 left-1/2 w-full max-w-10 -translate-x-1/2"
                    style={{ height: `${(total / max) * 100}%` }}
                  >
                    <span className="absolute inset-x-0 -top-5 text-center text-xs text-muted">{total}</span>
                    <div className="flex h-full flex-col-reverse overflow-hidden rounded-t-sm">
                      {series.map((s) =>
                        d.values[s.key] ? (
                          <div key={s.key} style={{ height: `${(d.values[s.key] / total) * 100}%`, background: s.color, boxShadow: EDGE }} />
                        ) : null,
                      )}
                    </div>
                  </div>
                </div>
                <span className="mt-1 truncate text-center text-xs text-muted">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {series.length > 1 && (
        <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color, boxShadow: EDGE }} aria-hidden="true" />
              {s.name}
            </span>
          ))}
        </figcaption>
      )}

      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={`${d.label}-${i}`}>
              <th scope="row">{d.label}</th>
              {series.map((s) => (
                <td key={s.key}>{d.values[s.key] || 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
