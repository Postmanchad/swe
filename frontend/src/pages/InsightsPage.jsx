import { useMemo, useState } from 'react';
import BarChart from '../components/BarChart';
import StatCard from '../components/StatCard';
import { useAssignments } from '../hooks/useAcademics';
import { useGoals, useTasks } from '../hooks/useGoals';
import { usePreferences } from '../preferences/context.js';
import { buildInsights } from '../utils/insights';

const RANGES = [
  { value: 4, label: '4 weeks' },
  { value: 8, label: '8 weeks' },
  { value: 12, label: '12 weeks' },
];

const SERIES = [
  { key: 'assignments', name: 'Assignments', color: 'var(--color-accent)' },
  { key: 'tasks', name: 'Tasks', color: 'color-mix(in srgb, var(--color-accent) 35%, var(--color-surface))' },
];

function Panel({ title, subtitle, children }) {
  return (
    <section aria-label={title} className="rounded-lg border border-line bg-surface p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      {subtitle && <p className="mb-3 mt-0.5 text-sm text-muted">{subtitle}</p>}
      {children}
    </section>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function InsightsPage() {
  const { prefs } = usePreferences();
  const [weekCount, setWeekCount] = useState(8);

  const assignments = useAssignments({ sort: 'due', limit: 500 });
  const tasks = useTasks();
  const goals = useGoals({ sort: 'target', limit: 500 });
  const error = assignments.error || tasks.error || goals.error;
  const loading = assignments.loading || tasks.loading || goals.loading;

  const insights = useMemo(
    () =>
      buildInsights({
        assignments: assignments.items,
        tasks: tasks.items,
        goals: goals.items,
        weekCount,
        weekStartsOn: prefs.weekStartsOn,
      }),
    [assignments.items, tasks.items, goals.items, weekCount, prefs.weekStartsOn],
  );

  const { thisWeek, delta, streak, onTime, courses, upcoming } = insights;
  const weeklyData = insights.weekly.map((w, i, all) => ({
    label: i === all.length - 1 ? 'This week' : w.label,
    values: { assignments: w.assignments, tasks: w.tasks },
  }));
  const upcomingData = upcoming.weeks.map((w) => ({ label: w.label, values: { assignments: w.assignments, tasks: w.tasks } }));
  const maxCourse = Math.max(1, ...courses.map((c) => c.count));

  const reloadAll = () => {
    assignments.reload();
    tasks.reload();
    goals.reload();
  };

  return (
    <div className="h-full overflow-y-auto px-4 pb-6 sm:px-6">
      <header className="flex flex-wrap items-center gap-3 py-3">
        <h1 className="flex-1 text-xl font-semibold tracking-tight sm:text-2xl">Insights</h1>
        <div role="group" aria-label="Time range" className="flex rounded-md border border-line bg-surface p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={weekCount === r.value}
              onClick={() => setWeekCount(r.value)}
              className={`h-8 rounded px-3 text-sm font-medium ${weekCount === r.value ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div role="alert" className="mb-3 flex items-center gap-3 rounded-md border border-now/40 bg-now/10 px-3 py-2 text-sm">
          <span className="flex-1">{error}</span>
          <button type="button" onClick={reloadAll} className="font-medium text-accent-text hover:underline">
            Retry
          </button>
        </div>
      )}

      {loading && assignments.items.length === 0 && tasks.items.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            <StatCard
              label="Finished this week"
              value={thisWeek.total}
              hint={delta === null ? '' : delta > 0 ? `${delta} more than last week` : delta < 0 ? `${-delta} fewer than last week` : 'Same as last week'}
            />
            <StatCard label="Day streak" value={streak} hint={streak === 0 ? 'Finish something today to start one' : 'Days in a row with something finished'} />
            <StatCard
              label="On-time rate"
              value={onTime.rate === null ? '-' : `${onTime.rate}%`}
              hint={onTime.total ? `${onTime.onTime} of ${plural(onTime.total, 'assignment')} on time` : 'No submissions in this range'}
            />
            <StatCard
              label="Overdue now"
              value={upcoming.overdue}
              danger={upcoming.overdue > 0}
              hint={upcoming.overdue ? 'Assignments and tasks past their due date' : 'Nothing is late'}
            />
            <StatCard
              label="Goal progress"
              value={insights.goals.average === null ? '-' : `${insights.goals.average}%`}
              hint={`${insights.goals.active} active, ${insights.goals.completed} completed`}
            />
          </div>

          <Panel title="Finished per week" subtitle={`Assignments and tasks you completed over the last ${weekCount} weeks.`}>
            <BarChart data={weeklyData} series={SERIES} label="Assignments and tasks finished per week" />
            {insights.completedInRange === 0 && (
              <p className="mt-3 text-sm text-muted">Nothing finished in this range yet. Tick off an assignment or a task and it will show up here.</p>
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Coming up" subtitle="Unfinished work due in the next four weeks.">
              <BarChart data={upcomingData} series={SERIES} label="Unfinished assignments and tasks due in each of the next four weeks" height={170} />
              <p className="mt-3 text-sm text-muted">{upcoming.overdue ? `${plural(upcoming.overdue, 'item')} already overdue, not counted above.` : 'Nothing overdue.'}</p>
            </Panel>

            <Panel title="Assignments by course" subtitle={`Finished in the last ${weekCount} weeks.`}>
              {courses.length === 0 ? (
                <p className="text-sm text-muted">No finished assignments in this range.</p>
              ) : (
                <ul className="space-y-3">
                  {courses.map((c) => (
                    <li key={c.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate">{c.name}</span>
                        <span className="shrink-0 text-muted">{c.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                        <div className="h-full rounded-full" style={{ width: `${(c.count / maxCourse) * 100}%`, background: c.color }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
