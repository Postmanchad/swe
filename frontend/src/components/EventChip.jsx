import { DEFAULT_COLOR, formatClock } from '../utils/events';

const OVERDUE_RED = 'var(--color-danger)';

// A one-line label used in the month view and the all-day row. Every kind of item has its own look,
// and the words "Due", "Goal" and "Task" mean it never depends on color alone:
//   calendar event  - tinted, with a colored left edge
//   assignment      - outlined in the course color, starts with "Due"
//   goal            - outlined and lightly filled, starts with "Goal"
//   task            - dashed outline, starts with "Task"
export default function EventChip({ event, onOpen }) {
  const color = event.color || DEFAULT_COLOR;
  const open = (e) => {
    e.stopPropagation();
    onOpen(event);
  };
  const finished = event.done ? 'line-through opacity-60' : '';
  const base = 'block w-full truncate rounded px-1.5 py-0.5 text-left text-xs hover:brightness-95';

  if (event.kind === 'assignment') {
    const label = `${event.done ? '✓ ' : ''}Due ${formatClock(event.start)} · ${event.title}`;
    return (
      <button
        type="button"
        onClick={open}
        title={`${label} (${event.courseName})`}
        className={`${base} ${finished}`}
        style={{
          backgroundColor: 'var(--color-surface)',
          border: `1.5px solid ${event.overdue ? OVERDUE_RED : color}`,
          color: event.overdue ? OVERDUE_RED : 'var(--color-ink)',
        }}
      >
        {label}
      </button>
    );
  }

  if (event.kind === 'goal' || event.kind === 'task') {
    const isGoal = event.kind === 'goal';
    const label = `${event.done ? '✓ ' : ''}${isGoal ? 'Goal' : 'Task'} · ${event.title}`;
    return (
      <button
        type="button"
        onClick={open}
        title={event.goalTitle ? `${label} (${event.goalTitle})` : label}
        className={`${base} ${finished}`}
        style={{
          backgroundColor: isGoal ? `${color}1f` : 'var(--color-surface)',
          border: `1.5px ${isGoal ? 'solid' : 'dashed'} ${color}`,
          color: 'var(--color-ink)',
        }}
      >
        {label}
      </button>
    );
  }

  const label = event.all_day ? event.title : `${formatClock(event.start)} ${event.title}`;
  return (
    <button
      type="button"
      onClick={open}
      title={label}
      className={base}
      style={
        event.all_day
          ? { backgroundColor: color, color: '#fff' }
          : { backgroundColor: `${color}22`, borderLeft: `3px solid ${color}`, color: 'var(--color-ink)' }
      }
    >
      {event.recurring && <span aria-label="repeats">↻ </span>}
      {label}
    </button>
  );
}
