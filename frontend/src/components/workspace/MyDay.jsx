import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Sun, CheckSquare, Circle, Target, BookOpen, Flag,
  ArrowRight, Plus, CheckCircle2, Clock
} from 'lucide-react';
import { taskService } from '../../services/taskService';
import { lessonService } from '../../services/lessonService';
import { goalService } from '../../services/goalService';
import { formatFirestoreDate } from '../../utils/formatters';

const getLocalTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const MyDay = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.uid;
  const { tasks, prospects, lessons, goals, tasksLoading: loading } = useWorkspaceData();

  const [todayFormatted] = useState(() =>
    new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    })
  );
  const [todayKey] = useState(getLocalTodayKey);

  const myPendingTasks = tasks.filter(
    (t) => t.status !== 'Done' && taskService.isTaskAssignedToUser(t, currentUserId)
  );
  const myFollowUps = prospects.filter(
    (p) =>
      (!p.owner || p.owner === currentUserId) &&
      !['Joined', 'Lost', 'Converted', 'Closed'].includes(p.stage || p.status)
  );
  const pendingLessons = lessons.filter((l) => !l.isCompletedForMe);
  const dailyGoals = goals.filter((g) => g.period === 'Daily');
  const completedDailyGoals = dailyGoals.filter((g) => (g.current || 0) >= (g.target || 1));

  const handleToggleTaskDone = async (task) => {
    try {
      const nextStatus = task.status === 'Done' ? 'Todo' : 'Done';
      await taskService.updateTask(task._id || task.id, { status: nextStatus });
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const handleCompleteLesson = async (lessonId) => {
    try {
      await lessonService.toggleComplete(lessonId, currentUserId, false);
    } catch (err) {
      console.error('Failed to complete lesson:', err);
    }
  };

  const handleIncrementGoal = async (goal) => {
    try {
      const nextVal = Math.min((goal.target || 1) + 999, (goal.current || 0) + 1);
      await goalService.updateGoal(goal._id || goal.id, { current: nextVal });
    } catch (err) {
      console.error('Failed to update goal:', err);
    }
  };

  if (loading) {
    return <div className="flex-center py-12 text-sm text-app-muted">Loading your daily workspace plan...</div>;
  }

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <Sun size={20} className="text-amber-400 light:text-amber-500 shrink-0" />
            Good day, {user?.name?.split(' ')[0] || 'Welcome'}
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            {todayFormatted} · Focus on today&apos;s priorities to keep your streak alive
          </p>
        </div>

        <button
          type="button"
          className="btn-primary py-2 px-4 text-sm self-start sm:self-auto"
          onClick={() => onNavigateTab?.('Goals')}
        >
          <Plus size={16} /> Set Daily Goal
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab?.('Tasks')}
          className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-sky-500 p-4 md:p-5 hover:border-sky-500 transition-colors light:shadow-sm"
        >
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <CheckSquare size={14} className="text-sky-400 light:text-sky-600" /> Tasks Left
          </div>
          <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
            {myPendingTasks.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.('Prospects')}
          className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-amber-500 p-4 md:p-5 hover:border-amber-500 transition-colors light:shadow-sm"
        >
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <Target size={14} className="text-amber-400 light:text-amber-600" /> Follow-ups
          </div>
          <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
            {myFollowUps.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.('Learn')}
          className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-emerald-500 p-4 md:p-5 hover:border-emerald-500 transition-colors light:shadow-sm"
        >
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <BookOpen size={14} className="text-emerald-400 light:text-emerald-600" /> Pending Lessons
          </div>
          <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
            {pendingLessons.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.('Goals')}
          className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-rose-500 p-4 md:p-5 hover:border-rose-500 transition-colors light:shadow-sm"
        >
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <Flag size={14} className="text-rose-400 light:text-rose-600" /> Daily Goals
          </div>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-2xl md:text-3xl font-bold text-app-text">
              {completedDailyGoals.length}
            </span>
            <span className="text-sm text-app-muted">/{dailyGoals.length}</span>
          </div>
        </button>
      </div>

      {/* Main 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {/* Priority Tasks */}
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-sky-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm md:text-base font-bold text-app-text flex items-center gap-2">
              <CheckSquare size={17} className="text-sky-400 light:text-sky-600" /> Priority Tasks
            </h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
              onClick={() => onNavigateTab?.('Tasks')}
            >
              View all <ArrowRight size={13} />
            </button>
          </div>

          {myPendingTasks.length === 0 ? (
            <p className="text-xs text-app-muted py-3">
              All caught up! No pending tasks assigned right now.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {myPendingTasks.slice(0, 5).map((task) => {
                const dueKey = task.due_date ? String(task.due_date).slice(0, 10) : null;
                const overdue = dueKey && dueKey < todayKey;
                const dueToday = dueKey && dueKey === todayKey;
                return (
                  <button
                    key={task._id || task.id}
                    type="button"
                    onClick={() => handleToggleTaskDone(task)}
                    className="w-full text-left flex items-start gap-3 p-3 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border hover:border-app-primary transition-colors"
                  >
                    <Circle size={17} className="text-sky-400 light:text-blue-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-app-text truncate">{task.title}</div>
                      {task.due_date && (
                        <div
                          className={`text-[11px] font-medium flex items-center gap-1 mt-1 ${
                            overdue
                              ? 'text-rose-400 light:text-rose-600'
                              : dueToday
                                ? 'text-amber-400 light:text-amber-600'
                                : 'text-app-muted'
                          }`}
                        >
                          <Clock size={11} />
                          {overdue
                            ? `Overdue · ${formatFirestoreDate(task.due_date)}`
                            : dueToday
                              ? 'Due Today'
                              : `Due ${formatFirestoreDate(task.due_date)}`}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Daily Goals */}
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-rose-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm md:text-base font-bold text-app-text flex items-center gap-2">
              <Flag size={17} className="text-rose-400 light:text-rose-600" /> Today&apos;s Goals
            </h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
              onClick={() => onNavigateTab?.('Goals')}
            >
              Manage <ArrowRight size={13} />
            </button>
          </div>

          {dailyGoals.length === 0 ? (
            <p className="text-xs text-app-muted py-3">
              No daily targets set yet. Add a daily goal (e.g., &quot;Call 5 prospects&quot;) to track momentum.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {dailyGoals.slice(0, 4).map((goal) => {
                const pct = Math.min(100, Math.round(((goal.current || 0) / (goal.target || 1)) * 100));
                const done = (goal.current || 0) >= (goal.target || 1);
                return (
                  <div
                    key={goal._id || goal.id}
                    className="p-3 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-sm font-medium text-app-text truncate">{goal.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-semibold font-mono ${
                            done ? 'text-emerald-400 light:text-emerald-600' : 'text-app-muted'
                          }`}
                        >
                          {goal.current || 0}/{goal.target}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleIncrementGoal(goal)}
                          className="px-2 py-0.5 rounded-md bg-app-primary hover:bg-app-primary-hover text-white text-xs font-bold transition-colors"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          done ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Prospect Follow-ups */}
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-amber-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm md:text-base font-bold text-app-text flex items-center gap-2">
              <Target size={17} className="text-amber-400 light:text-amber-600" /> Prospect Follow-ups
            </h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
              onClick={() => onNavigateTab?.('Prospects')}
            >
              Pipeline <ArrowRight size={13} />
            </button>
          </div>

          {myFollowUps.length === 0 ? (
            <p className="text-xs text-app-muted py-3">
              No active leads to follow up. Add a new prospect in the Prospects tab.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {myFollowUps.slice(0, 4).map((p) => (
                <button
                  key={p._id || p.id}
                  type="button"
                  onClick={() => onNavigateTab?.('Prospects')}
                  className="w-full text-left flex items-center justify-between gap-2 p-3 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border hover:border-app-primary transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-app-text truncate">{p.name}</div>
                    <div className="text-xs text-app-muted truncate mt-0.5">
                      {p.mobile || p.city || 'Active lead'}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700 shrink-0">
                    {p.stage || p.status || 'New'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Next Pending Training */}
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-emerald-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm md:text-base font-bold text-app-text flex items-center gap-2">
              <BookOpen size={17} className="text-emerald-400 light:text-emerald-600" /> Next Training Step
            </h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
              onClick={() => onNavigateTab?.('Learn')}
            >
              Library <ArrowRight size={13} />
            </button>
          </div>

          {pendingLessons.length === 0 ? (
            <div className="flex items-center gap-2 text-emerald-400 light:text-emerald-600 text-sm font-medium py-3">
              <CheckCircle2 size={18} /> All available training lessons completed!
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {pendingLessons.slice(0, 2).map((lesson) => (
                <div
                  key={lesson._id}
                  className="p-3 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400 light:text-emerald-600">
                      {lesson.folder} · {lesson.minutes || 5} min
                    </div>
                    <div className="text-sm font-semibold text-app-text truncate mt-0.5">
                      {lesson.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCompleteLesson(lesson._id)}
                    className="btn-ghost py-1.5 px-3 text-xs border border-app-border shrink-0"
                  >
                    Mark Done
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default MyDay;
