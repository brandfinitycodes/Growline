import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Award, BookOpen, CheckSquare, Target, Flag, TrendingUp, ArrowRight
} from 'lucide-react';
import { taskService } from '../../services/taskService';

const MyPerformance = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.uid;
  const { tasks, prospects, lessons, goals, tasksLoading: loading } = useWorkspaceData();

  const myTasks = tasks.filter((t) => taskService.isTaskAssignedToUser(t, currentUserId));
  const doneTasks = myTasks.filter((t) => t.status === 'Done').length;
  const taskRate = myTasks.length > 0 ? Math.round((doneTasks / myTasks.length) * 100) : 0;

  const completedLessons = lessons.filter((l) => l.isCompletedForMe).length;
  const trainingPct = lessons.length > 0 ? Math.round((completedLessons / lessons.length) * 100) : 0;

  const myProspects = prospects.filter((p) => !p.owner || p.owner === currentUserId);
  const convertedProspects = myProspects.filter((p) =>
    ['Joined', 'Converted', 'Closed'].includes(p.stage || p.status)
  ).length;
  const activeProspects = myProspects.length - convertedProspects;

  const completedGoals = goals.filter((g) => (g.current || 0) >= (g.target || 1)).length;

  const activityScore = Math.min(
    100,
    Math.round(
      trainingPct * 0.4 + taskRate * 0.35 + Math.min(100, myProspects.length * 20) * 0.25
    )
  );

  const scoreStyle =
    activityScore >= 75
      ? {
          label: 'Top Performer',
          topBorder: 'border-t-emerald-500',
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 light:bg-emerald-50 light:text-emerald-700'
        }
      : activityScore >= 40
        ? {
            label: 'Building Momentum',
            topBorder: 'border-t-sky-500',
            bar: 'bg-sky-500',
            badge: 'bg-sky-500/15 text-sky-400 border-sky-500/40 light:bg-sky-50 light:text-sky-700'
          }
        : {
            label: 'Getting Started',
            topBorder: 'border-t-amber-500',
            bar: 'bg-amber-500',
            badge: 'bg-amber-500/15 text-amber-400 border-amber-500/40 light:bg-amber-50 light:text-amber-700'
          };

  if (loading) {
    return <div className="flex-center py-12 text-sm text-app-muted">Loading your personal performance...</div>;
  }

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      <div>
        <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
          <TrendingUp size={20} className="icon-blue shrink-0" />
          My Performance
        </h2>
        <p className="text-xs text-app-muted mt-0.5">
          Personal training progress, task completion, prospect conversions, and goal momentum
        </p>
      </div>

      {/* Hero Activity Score Card */}
      <section
        className={`bg-app-surface light:bg-white border border-app-border border-t-[3px] ${scoreStyle.topBorder} rounded-2xl p-5 md:p-6 light:shadow-sm`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="text-xs font-medium text-app-muted mb-1">Personal Activity Score</div>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-4xl font-extrabold text-app-text leading-none">
                {activityScore}
              </span>
              <span className="text-base text-app-muted font-medium">/ 100</span>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold ${scoreStyle.badge}`}
          >
            <Award size={15} /> {scoreStyle.label}
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${scoreStyle.bar}`}
            style={{ width: `${activityScore}%` }}
          />
        </div>
      </section>

      {/* 4 Breakdown KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-emerald-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <BookOpen size={14} className="text-emerald-400 light:text-emerald-600" /> Training
          </div>
          <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
            {trainingPct}%
          </div>
          <div className="text-xs text-app-muted mt-1">
            {completedLessons} of {lessons.length} lessons
          </div>
        </div>

        <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-sky-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <CheckSquare size={14} className="text-sky-400 light:text-sky-600" /> Tasks Done
          </div>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-2xl md:text-3xl font-bold text-app-text">{doneTasks}</span>
            <span className="text-sm text-app-muted">/{myTasks.length}</span>
          </div>
          <div className="text-xs text-app-muted mt-1">{taskRate}% completion rate</div>
        </div>

        <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-amber-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <Target size={14} className="text-amber-400 light:text-amber-600" /> Conversions
          </div>
          <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
            {convertedProspects}
          </div>
          <div className="text-xs text-app-muted mt-1">{activeProspects} active leads</div>
        </div>

        <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-rose-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
          <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
            <Flag size={14} className="text-rose-400 light:text-rose-600" /> Goals Hit
          </div>
          <div className="flex items-baseline gap-1 font-mono">
            <span className="text-2xl md:text-3xl font-bold text-app-text">{completedGoals}</span>
            <span className="text-sm text-app-muted">/{goals.length}</span>
          </div>
          <div className="text-xs text-app-muted mt-1">Personal targets achieved</div>
        </div>
      </div>

      {/* Next Best Actions */}
      <section className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 md:p-5 light:shadow-sm">
        <h3 className="text-base font-bold text-app-text mb-3">Ways to Boost Your Score</h3>
        <div className="flex flex-col gap-2">
          {trainingPct < 100 && (
            <button
              type="button"
              onClick={() => onNavigateTab?.('Learn')}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border text-sm font-medium text-app-text hover:border-app-primary transition-colors text-left"
            >
              <span>
                Complete your next lesson in Learn Library ({lessons.length - completedLessons} remaining)
              </span>
              <ArrowRight size={15} className="text-app-muted shrink-0" />
            </button>
          )}
          {doneTasks < myTasks.length && (
            <button
              type="button"
              onClick={() => onNavigateTab?.('Tasks')}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border text-sm font-medium text-app-text hover:border-app-primary transition-colors text-left"
            >
              <span>Finish {myTasks.length - doneTasks} pending task(s)</span>
              <ArrowRight size={15} className="text-app-muted shrink-0" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab?.('Prospects')}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border text-sm font-medium text-app-text hover:border-app-primary transition-colors text-left"
          >
            <span>Add or follow up with prospects in your pipeline</span>
            <ArrowRight size={15} className="text-app-muted shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
};

export default MyPerformance;
