import { describe, it, expect } from 'vitest';
import {
  buildInsights,
  buildWeeks,
  byCourse,
  completionEvents,
  currentStreak,
  goalSummary,
  onTimeStats,
  upcomingLoad,
  upcomingLabel,
  weeklyCompletions,
} from './insights';

const d = (y, m, day, h = 12, min = 0) => new Date(y, m - 1, day, h, min);
const iso = (y, m, day, h = 12, min = 0) => d(y, m, day, h, min).toISOString();

// Thursday, Nov 12 2026. The week (Sunday start) is Nov 8 to Nov 14.
const NOW = d(2026, 11, 12, 15, 0);

const assignment = (extra = {}) => ({
  id: 1,
  course_id: 1,
  course_name: 'COSC 369',
  course_color: '#0f8b7d',
  status: 'todo',
  due_at: iso(2026, 11, 20),
  submitted_at: null,
  ...extra,
});
const task = (extra = {}) => ({ id: 1, status: 'todo', due_date: null, completed_at: null, ...extra });

describe('buildWeeks', () => {
  it('returns consecutive weeks, oldest first, ending with the current week', () => {
    const weeks = buildWeeks(4, NOW);
    expect(weeks).toHaveLength(4);
    expect(weeks.map((w) => w.label)).toEqual(['Oct 18', 'Oct 25', 'Nov 1', 'Nov 8']);
    expect(weeks[3].start.getTime()).toBe(d(2026, 11, 8, 0).getTime());
    weeks.forEach((w) => expect((w.end - w.start) / 86_400_000 > 6.9 && (w.end - w.start) / 86_400_000 < 7.1).toBe(true));
  });

  it('respects a Monday week start', () => {
    expect(buildWeeks(1, NOW, 1)[0].label).toBe('Nov 9');
  });
});

describe('completionEvents', () => {
  it('counts finished assignments and tasks that have a completion time', () => {
    const events = completionEvents(
      [
        assignment({ id: 1, status: 'submitted', submitted_at: iso(2026, 11, 10) }),
        assignment({ id: 2, status: 'graded', submitted_at: iso(2026, 11, 9) }),
        assignment({ id: 3, status: 'todo' }),
        assignment({ id: 4, status: 'submitted', submitted_at: null }),
      ],
      [task({ id: 1, status: 'done', completed_at: iso(2026, 11, 11) }), task({ id: 2, status: 'in_progress' }), task({ id: 3, status: 'done', completed_at: null })],
    );
    expect(events.map((e) => e.kind)).toEqual(['assignment', 'assignment', 'task']);
  });
});

describe('weeklyCompletions', () => {
  const weeks = buildWeeks(2, NOW);
  const events = completionEvents(
    [
      assignment({ status: 'submitted', submitted_at: iso(2026, 11, 8, 0, 0) }), // first moment of this week
      assignment({ status: 'submitted', submitted_at: iso(2026, 11, 7, 23, 59) }), // last minute of last week
    ],
    [task({ status: 'done', completed_at: iso(2026, 11, 12) })],
  );

  it('puts each completion in the right week, with the week start inclusive', () => {
    const [last, current] = weeklyCompletions(events, weeks);
    expect([last.assignments, last.tasks, last.total]).toEqual([1, 0, 1]);
    expect([current.assignments, current.tasks, current.total]).toEqual([1, 1, 2]);
  });
});

describe('currentStreak', () => {
  const at = (...args) => ({ at: d(...args) });

  it('counts days in a row ending today', () => {
    expect(currentStreak([at(2026, 11, 12), at(2026, 11, 11), at(2026, 11, 10)], NOW)).toBe(3);
  });

  it('keeps the streak alive when today is still empty', () => {
    expect(currentStreak([at(2026, 11, 11), at(2026, 11, 10)], NOW)).toBe(2);
  });

  it('breaks on a missed day, and counts several completions in a day once', () => {
    expect(currentStreak([at(2026, 11, 12, 9), at(2026, 11, 12, 18), at(2026, 11, 10)], NOW)).toBe(1);
  });

  it('is zero with no recent completions', () => {
    expect(currentStreak([], NOW)).toBe(0);
    expect(currentStreak([at(2026, 11, 8)], NOW)).toBe(0);
  });
});

describe('onTimeStats', () => {
  const from = d(2026, 11, 1, 0);
  const to = d(2026, 11, 15, 0);

  it('separates on-time from late, counting the exact due time as on time', () => {
    const stats = onTimeStats(
      [
        assignment({ status: 'submitted', due_at: iso(2026, 11, 10, 12), submitted_at: iso(2026, 11, 9, 12) }),
        assignment({ status: 'submitted', due_at: iso(2026, 11, 10, 12), submitted_at: iso(2026, 11, 10, 12) }),
        assignment({ status: 'submitted', due_at: iso(2026, 11, 10, 12), submitted_at: iso(2026, 11, 11, 12) }),
        assignment({ status: 'todo' }),
      ],
      from,
      to,
    );
    expect(stats).toEqual({ onTime: 2, late: 1, total: 3, rate: 67 });
  });

  it('ignores submissions outside the range and has no rate when nothing was submitted', () => {
    const stats = onTimeStats([assignment({ status: 'submitted', due_at: iso(2026, 10, 1), submitted_at: iso(2026, 10, 1) })], from, to);
    expect(stats).toEqual({ onTime: 0, late: 0, total: 0, rate: null });
  });
});

describe('byCourse', () => {
  const from = d(2026, 11, 1, 0);
  const to = d(2026, 11, 15, 0);
  const done = (course_id, course_name, extra = {}) =>
    assignment({ course_id, course_name, status: 'submitted', submitted_at: iso(2026, 11, 10), ...extra });

  it('groups finished assignments by course, busiest first, ties by name', () => {
    const result = byCourse([done(2, 'Databases'), done(1, 'Algorithms'), done(1, 'Algorithms'), done(3, 'Biology')], from, to);
    expect(result.map((c) => [c.name, c.count])).toEqual([['Algorithms', 2], ['Biology', 1], ['Databases', 1]]);
  });

  it('falls back to the default color for a course without one', () => {
    expect(byCourse([done(1, 'X', { course_color: null })], from, to)[0].color).toBe('#3a5bdb');
  });
});

describe('upcomingLoad', () => {
  it('splits unfinished work into overdue and the coming weeks', () => {
    const { weeks, overdue } = upcomingLoad(
      [
        assignment({ id: 1, due_at: iso(2026, 11, 12, 20) }), // later today: this week, not overdue
        assignment({ id: 2, due_at: iso(2026, 11, 12, 9) }), // earlier today: overdue
        assignment({ id: 3, due_at: iso(2026, 11, 17) }), // next week
        assignment({ id: 4, due_at: iso(2026, 11, 18), status: 'submitted', submitted_at: iso(2026, 11, 12) }), // finished: ignored
        assignment({ id: 5, due_at: iso(2027, 3, 1) }), // beyond the horizon: ignored
      ],
      [
        task({ id: 1, due_date: '2026-11-12' }), // due today: not overdue
        task({ id: 2, due_date: '2026-11-11' }), // yesterday: overdue
        task({ id: 3, due_date: '2026-11-19' }), // the week after next
        task({ id: 4, due_date: null }), // no date: ignored
        task({ id: 5, due_date: '2026-11-13', status: 'done', completed_at: iso(2026, 11, 12) }), // done: ignored
      ],
      NOW,
    );
    expect(weeks.map((w) => w.label)).toEqual(['This week', 'Next week', 'Nov 22', 'Nov 29']);
    expect(weeks.map((w) => [w.assignments, w.tasks, w.total])).toEqual([[1, 1, 2], [1, 1, 2], [0, 0, 0], [0, 0, 0]]);
    expect(overdue).toBe(2);
  });

  it('labels the first weeks and then uses dates', () => {
    expect([upcomingLabel(0, d(2026, 11, 8)), upcomingLabel(1, d(2026, 11, 15)), upcomingLabel(2, d(2026, 11, 22))]).toEqual(['This week', 'Next week', 'Nov 22']);
  });
});

describe('goalSummary', () => {
  it('averages progress across active goals and counts completed ones', () => {
    expect(
      goalSummary([
        { status: 'active', progress: 50 },
        { status: 'active', progress: 25 },
        { status: 'completed', progress: 100 },
        { status: 'abandoned', progress: 0 },
      ]),
    ).toEqual({ active: 2, completed: 1, average: 38 });
  });

  it('has no average when there are no active goals', () => {
    expect(goalSummary([]).average).toBe(null);
  });
});

describe('buildInsights', () => {
  it('puts it all together, including the change since last week', () => {
    const insights = buildInsights({
      assignments: [
        assignment({ id: 1, status: 'submitted', due_at: iso(2026, 11, 13), submitted_at: iso(2026, 11, 10) }),
        assignment({ id: 2, status: 'submitted', due_at: iso(2026, 11, 6), submitted_at: iso(2026, 11, 5) }),
      ],
      tasks: [task({ id: 1, status: 'done', completed_at: iso(2026, 11, 11) }), task({ id: 2, status: 'done', completed_at: iso(2026, 11, 12) })],
      goals: [{ status: 'active', progress: 40 }],
      weekCount: 4,
      now: NOW,
    });
    expect(insights.thisWeek.total).toBe(3);
    expect(insights.delta).toBe(2); // 3 this week versus 1 last week
    expect(insights.completedInRange).toBe(4);
    expect(insights.streak).toBe(3); // Nov 10, 11 and 12
    expect(insights.onTime.rate).toBe(100);
    expect(insights.courses[0].count).toBe(2);
    expect(insights.goals.average).toBe(40);
  });
});
