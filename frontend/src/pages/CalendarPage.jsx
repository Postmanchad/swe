import { useMemo, useState } from 'react';
import AssignmentModal from '../components/AssignmentModal';
import CalendarHeader from '../components/CalendarHeader';
import EventModal from '../components/EventModal';
import GoalModal from '../components/GoalModal';
import MonthView from '../components/MonthView';
import TaskModal from '../components/TaskModal';
import TimeGrid from '../components/TimeGrid';
import YearView from '../components/YearView';
import useEvents from '../hooks/useEvents';
import { useAssignments, useCourses } from '../hooks/useAcademics';
import { useGoals, useTasks } from '../hooks/useGoals';
import { getWeekDays, shiftDate, startOfDay } from '../utils/calendar';
import { eventDayKeys, getVisibleRange } from '../utils/events';
import { usePreferences } from '../preferences/context.js';
import { assignmentToItem, getCalendarDueItems } from '../utils/dueItems';

export default function CalendarPage() {
  const { prefs } = usePreferences();
  const weekStartsOn = prefs.weekStartsOn;
  const [view, setView] = useState(() => prefs.defaultView);
  const [date, setDate] = useState(() => startOfDay(new Date()));
  const [target, setTarget] = useState(null); // null, { mode: 'create', start } or { mode: 'edit', id }
  const [dueTarget, setDueTarget] = useState(null); // an assignment being edited
  const [goalTarget, setGoalTarget] = useState(null); // a goal being edited
  const [taskTarget, setTaskTarget] = useState(null); // a task being edited
  const today = startOfDay(new Date());

  const events = useEvents(view, date, weekStartsOn);
  const { from, to } = getVisibleRange(view, date, weekStartsOn);
  const due = useAssignments({ due_from: from, due_to: to, sort: 'due', limit: 500 });
  const courses = useCourses();
  const goals = useGoals({ sort: 'target', limit: 500 });
  const tasks = useTasks();

  // Events, assignment due dates, and the goals and tasks switched on for the calendar are drawn together.
  const items = useMemo(
    () => [
      ...events.events,
      ...getCalendarDueItems(due.items, goals.items),
    ],
    [events.events, due.items, goals.items, tasks.items],
  );
  const eventKeys = useMemo(() => eventDayKeys(items), [items]);
  const error = events.error || due.error || goals.error || tasks.error;

  const openDay = (day) => {
    setDate(day);
    setView('day');
  };
  const openMonth = (day) => {
    setDate(day);
    setView('month');
  };
  const createAt = (start) => setTarget({ mode: 'create', start });
  const openItem = (item) => {
    if (item.kind === 'assignment') setDueTarget(item.assignment);
    else if (item.kind === 'goal') setGoalTarget(item.record);
    else if (item.kind === 'task') setTaskTarget(item.record);
    else setTarget({ mode: 'edit', id: item.id });
  };
  const saved = () => {
    setTarget(null);
    events.reload();
  };
  const dueSaved = () => {
    setDueTarget(null);
    due.reload();
  };
  // A goal's progress comes from its tasks, and deleting a goal deletes its tasks, so reload both.
  const planSaved = () => {
    setGoalTarget(null);
    setTaskTarget(null);
    goals.reload();
    tasks.reload();
  };

  return (
    <div className="flex h-full flex-col">
      <CalendarHeader
        view={view}
        date={date}
        weekStartsOn={weekStartsOn}
        onViewChange={setView}
        onPrev={() => setDate((d) => shiftDate(view, d, -1))}
        onNext={() => setDate((d) => shiftDate(view, d, 1))}
        onToday={() => setDate(startOfDay(new Date()))}
        onNewEvent={() => createAt(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 9, 0))}
      />

      {error && (
        <div
          role="alert"
          className="mx-4 mb-3 flex items-center gap-3 rounded-md border border-now/40 bg-now/10 px-3 py-2 text-sm sm:mx-6"
        >
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => {
              events.reload();
              due.reload();
              goals.reload();
              tasks.reload();
            }}
            className="font-medium text-accent-text hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      <main className="min-h-0 flex-1 px-4 pb-4 sm:px-6 sm:pb-6">
        {view === 'month' && (
          <MonthView
            date={date}
            weekStartsOn={weekStartsOn}
            today={today}
            events={items}
            onSelectDay={openDay}
            onCreate={createAt}
            onOpenEvent={openItem}
          />
        )}
        {view === 'week' && (
          <TimeGrid
            days={getWeekDays(date, weekStartsOn)}
            today={today}
            events={items}
            onSelectDay={openDay}
            onCreate={createAt}
            onOpenEvent={openItem}
          />
        )}
        {view === 'day' && (
          <TimeGrid days={[date]} today={today} events={items} onCreate={createAt} onOpenEvent={openItem} />
        )}
        {view === 'year' && (
          <YearView date={date} today={today} weekStartsOn={weekStartsOn} eventKeys={eventKeys} onSelectMonth={openMonth} onSelectDay={openDay} />
        )}
      </main>

      {target && (
        <EventModal
          key={target.mode === 'edit' ? `edit-${target.id}` : `new-${target.start.getTime()}`}
          target={target}
          onClose={() => setTarget(null)}
          onSaved={saved}
        />
      )}

      {/* The forms below wait for the lists they fill their dropdowns from. */}
      {dueTarget && !courses.loading && (
        <AssignmentModal
          key={dueTarget.id}
          assignment={dueTarget}
          courses={courses.items}
          onClose={() => setDueTarget(null)}
          onSaved={dueSaved}
        />
      )}
      {goalTarget && (
        <GoalModal key={goalTarget.id} goal={goalTarget} onClose={() => setGoalTarget(null)} onSaved={planSaved} />
      )}
      {taskTarget && !goals.loading && (
        <TaskModal
          key={taskTarget.id}
          task={taskTarget}
          goals={goals.items}
          onClose={() => setTaskTarget(null)}
          onSaved={planSaved}
        />
      )}
    </div>
  );
}
