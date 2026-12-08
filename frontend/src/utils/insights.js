// Calculations behind the Insights page. Everything here is a pure function of the data it is given.
//   assignments: rows from GET /assignments (submitted_at, due_at, status, course_id, course_name, course_color, ...)
//   tasks:       rows from GET /tasks (completed_at, due_date 'YYYY-MM-DD', status, ...)
//   goals:       rows from GET /goals (status, progress)

import { isDone } from './academic';
import { MONTH_SHORT, addDays, startOfDay, startOfWeek } from './calendar';
import { parseLocalDate } from './eventForm';
import { DEFAULT_COLOR, toDateInput } from './events';

const dueOf = (a) => a.due ?? new Date(a.due_at);

// `count` consecutive weeks, oldest first, ending with the week that contains `now`.
export function buildWeeks(count, now = new Date(), weekStartsOn = 0) {
  const thisWeek = startOfWeek(now, weekStartsOn);
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(thisWeek, -7 * (count - 1 - i));
    return { start, end: addDays(start, 7), label: `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}` };
  });
}

// One entry per finished assignment or task that has a completion time.
export function completionEvents(assignments, tasks) {
  const events = [];
  for (const a of assignments) {
    if (isDone(a.status) && a.submitted_at) events.push({ kind: 'assignment', at: new Date(a.submitted_at) });
  }
  for (const t of tasks) {
    if (t.status === 'done' && t.completed_at) events.push({ kind: 'task', at: new Date(t.completed_at) });
  }
  return events.filter((e) => !Number.isNaN(e.at.getTime()));
}

// How many assignments and tasks were finished in each week.
export function weeklyCompletions(events, weeks) {
  return weeks.map((w) => {
    const inWeek = events.filter((e) => e.at >= w.start && e.at < w.end);
    const assignments = inWeek.filter((e) => e.kind === 'assignment').length;
    const tasks = inWeek.length - assignments;
    return { label: w.label, start: w.start, assignments, tasks, total: inWeek.length };
  });
}

// Days in a row with at least one completion, counting back from today.
// Today is allowed to be empty without breaking the streak, because the day is not over yet.
export function currentStreak(events, now = new Date()) {
  const days = new Set(events.map((e) => toDateInput(e.at)));
  let day = startOfDay(now);
  if (!days.has(toDateInput(day))) day = addDays(day, -1);
  let streak = 0;
  while (days.has(toDateInput(day))) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

// Of the assignments submitted in [from, to), how many were in on or before the due time.
export function onTimeStats(assignments, from, to) {
  let onTime = 0;
  let late = 0;
  for (const a of assignments) {
    if (!isDone(a.status) || !a.submitted_at) continue;
    const submitted = new Date(a.submitted_at);
    if (submitted < from || submitted >= to) continue;
    if (submitted <= dueOf(a)) onTime += 1;
    else late += 1;
  }
  const total = onTime + late;
  return { onTime, late, total, rate: total ? Math.round((onTime / total) * 100) : null };
}

// Assignments finished in [from, to), grouped by course, busiest first.
export function byCourse(assignments, from, to) {
  const groups = new Map();
  for (const a of assignments) {
    if (!isDone(a.status) || !a.submitted_at) continue;
    const submitted = new Date(a.submitted_at);
    if (submitted < from || submitted >= to) continue;
    const g = groups.get(a.course_id) ?? { id: a.course_id, name: a.course_name, color: a.course_color || DEFAULT_COLOR, count: 0 };
    g.count += 1;
    groups.set(a.course_id, g);
  }
  return [...groups.values()].sort((x, y) => y.count - x.count || x.name.localeCompare(y.name));
}

// Name for a bar in the "coming up" chart.
export const upcomingLabel = (i, start) => (i === 0 ? 'This week' : i === 1 ? 'Next week' : `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`);

// Unfinished work with a due date: how much is already overdue, and how much falls in each of the next weeks.
export function upcomingLoad(assignments, tasks, now = new Date(), weeksAhead = 4, weekStartsOn = 0) {
  const weeks = buildWeeks(weeksAhead, addDays(startOfWeek(now, weekStartsOn), 7 * (weeksAhead - 1)), weekStartsOn).map((w, i) => ({
    ...w,
    label: upcomingLabel(i, w.start),
    assignments: 0,
    tasks: 0,
    total: 0,
  }));
  const today = toDateInput(now);
  let overdue = 0;

  const place = (date, kind) => {
    const week = weeks.find((w) => date >= w.start && date < w.end);
    if (!week) return; // beyond the horizon
    week[kind] += 1;
    week.total += 1;
  };

  for (const a of assignments) {
    if (isDone(a.status)) continue;
    const due = dueOf(a);
    if (due < now) overdue += 1;
    else place(due, 'assignments');
  }
  for (const t of tasks) {
    if (t.status === 'done' || !t.due_date) continue;
    const day = String(t.due_date).slice(0, 10);
    const due = parseLocalDate(day);
    if (!due) continue;
    if (day < today) overdue += 1;
    else place(due, 'tasks');
  }
  return { weeks, overdue };
}

export function goalSummary(goals) {
  const active = goals.filter((g) => g.status === 'active');
  const completed = goals.filter((g) => g.status === 'completed').length;
  const average = active.length ? Math.round(active.reduce((sum, g) => sum + (g.progress || 0), 0) / active.length) : null;
  return { active: active.length, completed, average };
}

// Everything the Insights page shows, for `weekCount` weeks ending this week.
export function buildInsights({ assignments, tasks, goals, weekCount, weekStartsOn = 0, now = new Date() }) {
  const weeks = buildWeeks(weekCount, now, weekStartsOn);
  const events = completionEvents(assignments, tasks);
  const weekly = weeklyCompletions(events, weeks);
  const from = weeks[0].start;
  const to = weeks[weeks.length - 1].end;
  const thisWeek = weekly[weekly.length - 1];
  const lastWeek = weekly.length > 1 ? weekly[weekly.length - 2] : null;
  return {
    weekly,
    thisWeek,
    delta: lastWeek ? thisWeek.total - lastWeek.total : null,
    completedInRange: weekly.reduce((sum, w) => sum + w.total, 0),
    streak: currentStreak(events, now),
    onTime: onTimeStats(assignments, from, to),
    courses: byCourse(assignments, from, to),
    upcoming: upcomingLoad(assignments, tasks, now, 4, weekStartsOn),
    goals: goalSummary(goals),
  };
}
