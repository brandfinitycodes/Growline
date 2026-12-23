import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Calendar as CalendarIcon, ChevronLeft, ChevronRight,
  CheckSquare, Target, Bell, ArrowRight
} from 'lucide-react';
import { taskService } from '../../services/taskService';

const toDateKey = (raw) => {
  if (!raw) return null;
  const d = raw?.toDate ? raw.toDate() : new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const EVENT_STYLES = {
  task: {
    dot: 'bg-sky-400 light:bg-sky-500',
    border: 'border-l-sky-500',
    icon: 'text-sky-400 light:text-sky-600'
  },
  followup: {
    dot: 'bg-amber-400 light:bg-amber-500',
    border: 'border-l-amber-500',
    icon: 'text-amber-400 light:text-amber-600'
  },
  announcement: {
    dot: 'bg-emerald-400 light:bg-emerald-500',
    border: 'border-l-emerald-500',
    icon: 'text-emerald-400 light:text-emerald-600'
  }
};

const ActivityCalendar = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.uid;

  const [today] = useState(() => new Date());
  const todayKey = toDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const { tasks, prospects, announcements, tasksLoading: loading } = useWorkspaceData();

  const eventsByDate = {};
  const addEvent = (key, event) => {
    if (!key) return;
    if (!eventsByDate[key]) eventsByDate[key] = [];
    eventsByDate[key].push(event);
  };

  tasks.forEach((t) => {
    if (user?.role === 'Member' && !taskService.isTaskAssignedToUser(t, currentUserId)) return;
    const key = toDateKey(t.due_date);
    addEvent(key, {
      id: `task-${t._id || t.id}`,
      type: 'task',
      title: t.title,
      meta: t.status === 'Done' ? 'Completed' : 'Task due',
      tab: 'Tasks'
    });
  });

  prospects.forEach((p) => {
    const ownerId =
      typeof p.owner === 'object' ? (p.owner?._id || p.owner?.id)?.toString() : p.owner?.toString();
    if (ownerId && ownerId !== currentUserId && user?.role === 'Member') return;
    if (p.stage === 'Joined' || p.stage === 'Lost') return;
    const key = toDateKey(p.nextDate);
    addEvent(key, {
      id: `prospect-${p._id || p.id}`,
      type: 'followup',
      title: `Follow up: ${p.name}`,
      meta: `${p.stage || 'New'}${p.mobile ? ` · ${p.mobile}` : ''}`,
      tab: 'Prospects'
    });
  });

  announcements.forEach((a) => {
    const key = toDateKey(a.createdAt);
    addEvent(key, {
      id: `ann-${a._id || a.id}`,
      type: 'announcement',
      title: a.title || 'Announcement',
      meta: a.isUrgent ? 'Urgent Broadcast' : 'Announcement',
      tab: 'Announcements'
    });
  });

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric'
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  };

  const selectedEvents = eventsByDate[selectedKey] || [];
  const selectedLabel = selectedKey
    ? new Date(`${selectedKey}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      })
    : 'Select a day';

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  if (loading) {
    return <div className="flex-center py-12 text-sm text-app-muted">Loading activity calendar...</div>;
  }

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <CalendarIcon size={20} className="icon-blue shrink-0" />
            Activity Calendar
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            Monthly view of task deadlines, prospect follow-ups, and team broadcasts
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-app-muted bg-app-surface light:bg-white border border-app-border px-3.5 py-2 rounded-xl self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-500" /> Tasks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Follow-ups
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Announcements
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 items-start">
        {/* Calendar Grid */}
        <section className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-app-text">{monthLabel}</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="p-1.5 rounded-lg border border-app-border text-app-muted hover:text-app-text hover:bg-app-tertiary transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={handleGoToday}
                className="px-3 py-1.5 rounded-lg border border-app-border text-xs font-semibold text-app-text hover:bg-app-tertiary transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="p-1.5 rounded-lg border border-app-border text-app-muted hover:text-app-text hover:bg-app-tertiary transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-[11px] font-semibold text-app-muted py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="min-h-[48px]" />;

              const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = eventsByDate[dateKey] || [];
              const isSelected = dateKey === selectedKey;
              const isToday = dateKey === todayKey;
              const uniqueTypes = [...new Set(dayEvents.map((e) => e.type))].slice(0, 3);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedKey(dateKey)}
                  className={`min-h-[48px] rounded-xl p-1.5 flex flex-col items-center justify-between text-xs sm:text-sm transition-colors border ${
                    isSelected
                      ? 'bg-app-primary text-white border-app-primary font-bold'
                      : isToday
                        ? 'bg-app-bg light:bg-blue-50 text-app-text border-app-primary font-bold'
                        : 'bg-transparent text-app-text border-transparent hover:bg-app-tertiary/60 font-medium'
                  }`}
                >
                  <span className="font-mono">{day}</span>
                  <div className="flex gap-1 min-h-[6px]">
                    {uniqueTypes.map((type) => (
                      <span
                        key={type}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white' : EVENT_STYLES[type].dot
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Day Agenda */}
        <section className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 md:p-5 flex flex-col gap-3.5 light:shadow-sm">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted">
              Day Agenda
            </div>
            <h3 className="text-base font-bold text-app-text mt-0.5">{selectedLabel}</h3>
          </div>

          {selectedEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-app-border bg-app-bg light:bg-slate-50 p-6 text-center text-xs text-app-muted">
              No tasks, follow-ups, or announcements scheduled on this day.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {selectedEvents.map((ev) => {
                const Icon = ev.type === 'task' ? CheckSquare : ev.type === 'followup' ? Target : Bell;
                const style = EVENT_STYLES[ev.type] || EVENT_STYLES.task;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onNavigateTab?.(ev.tab)}
                    className={`w-full text-left bg-app-bg light:bg-slate-50 border border-app-border border-l-[3px] ${style.border} rounded-xl p-3 flex items-center justify-between gap-2.5 hover:border-app-primary transition-colors`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon size={16} className={`${style.icon} shrink-0`} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-app-text truncate">
                          {ev.title}
                        </div>
                        <div className="text-xs text-app-muted truncate">{ev.meta}</div>
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-app-muted shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ActivityCalendar;
