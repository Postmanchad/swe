// One headline number with a short explanation underneath.
export default function StatCard({ label, value, hint, danger = false }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 font-serif text-3xl font-semibold leading-tight ${danger ? 'text-danger' : 'text-ink'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
