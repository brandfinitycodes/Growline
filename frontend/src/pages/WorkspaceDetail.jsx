import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WorkspaceDataProvider, useWorkspaceData } from '../context/WorkspaceDataContext';
import { taskService } from '../services/taskService';
import { formatFirestoreDate } from '../utils/formatters';
import {
  ArrowLeft, Users, FileText, CheckSquare, Settings as SettingsIcon,
  Bell, LayoutTemplate, BookOpen, UserCircle, Target, ArrowUpRight, Menu, X,
  Sun, TrendingUp, Flag, Calendar, Circle, Clock, Layers, UserPlus, ChevronRight
} from 'lucide-react';
import Feed from '../components/workspace/Feed';
import Tasks from '../components/workspace/Tasks';
import Announcements from '../components/workspace/Announcements';
import Learn from '../components/workspace/Learn';
import TeamList from '../components/workspace/TeamList';
import Progress from '../components/workspace/Progress';
import Prospects from '../components/workspace/Prospects';
import MyDay from '../components/workspace/MyDay';
import MyPerformance from '../components/workspace/MyPerformance';
import GoalsAndNotes from '../components/workspace/GoalsAndNotes';
import ActivityCalendar from '../components/workspace/ActivityCalendar';
import NotificationCentre from '../components/workspace/NotificationCentre';
import ThemeToggle from '../components/ThemeToggle';

const VIEW_META = {
  Overview: { title: 'Overview' },
  MyDay: { title: 'My Day' },
  Tasks: { title: 'Tasks' },
  Prospects: { title: 'Prospects' },
  Calendar: { title: 'Activity Calendar' },
  Goals: { title: 'Goals & Notes' },
  MyPerformance: { title: 'My Performance' },
  Feed: { title: 'Official Feed' },
  Announcements: { title: 'Announcements' },
  Learn: { title: 'Learn Library' },
  Team: { title: 'Team Roster' },
  Progress: { title: 'Team Progress' }
};

const CLOSED_PROSPECT_STAGES = new Set(['Joined', 'Lost', 'Converted', 'Closed']);

const getLocalTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDueBadge = (dateStr, todayKey) => {
  if (!dateStr) return null;
  const normalized = String(dateStr).slice(0, 10);
  if (normalized < todayKey) {
    return {
      label: `Overdue · ${formatFirestoreDate(dateStr, normalized)}`,
      className: 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700'
    };
  }
  if (normalized === todayKey) {
    return {
      label: 'Due Today',
      className: 'bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700'
    };
  }
  return {
    label: formatFirestoreDate(dateStr, normalized),
    className: 'bg-app-tertiary text-app-muted light:bg-slate-100 light:text-slate-600'
  };
};

const getScopeLabel = (task) => {
  if (task.assigned_scope === 'member_and_downline') {
    return task.assigned_root_name ? `${task.assigned_root_name} + Team` : 'Team Group';
  }
  if (task.assigned_scope === 'downline') {
    return task.assigned_root_name ? `${task.assigned_root_name}'s Downline` : 'Downline';
  }
  if (task.assigned_scope === 'single' || task.assigned_to) {
    return 'Assigned';
  }
  return 'Everyone';
};

const NavButton = ({ active, icon: Icon, label, badge, badgeTone = 'neutral', onClick }) => {
  const badgeClasses =
    badgeTone === 'danger'
      ? 'bg-rose-500/20 text-rose-400 light:bg-rose-100 light:text-rose-700'
      : badgeTone === 'amber'
        ? 'bg-amber-500/20 text-amber-400 light:bg-amber-100 light:text-amber-700'
        : active
          ? 'bg-blue-500/25 text-sky-300 light:bg-blue-100 light:text-blue-700'
          : 'bg-app-tertiary text-app-muted light:bg-slate-100 light:text-slate-600';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`nav-item w-full justify-between text-left text-sm py-2.5 px-3 ${active ? 'active' : ''}`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <Icon size={17} className="shrink-0" />
        <span className="truncate">{label}</span>
      </span>
      {badge !== undefined && badge !== null && badge > 0 && (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold leading-none shrink-0 ${badgeClasses}`}>
          {badge}
        </span>
      )}
    </button>
  );
};

const WorkspaceContent = ({ user, id }) => {
  const {
    workspace,
    workspaceLoading: loading,
    workspaceError: error,
    teamMembers,
    tasks,
    prospects,
    lessons,
    announcements,
    goals
  } = useWorkspaceData();

  const [activeTab, setActiveTab] = useState('Overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [togglingTaskId, setTogglingTaskId] = useState(null);
  const [todayKey] = useState(getLocalTodayKey);

  const selectTab = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (loading) {
    return (
      <div className="layout flex-center min-h-screen w-full text-app-muted text-sm">
        Loading workspace details...
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="layout flex-center min-h-screen w-full flex-col gap-3 p-10 text-center">
        <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-600 flex-center">
          <Layers size={24} />
        </div>
        <h3 className="text-lg font-semibold text-app-text">Unable to load workspace</h3>
        <p className="text-sm text-app-muted max-w-sm">{error || 'Workspace not found'}</p>
        <Link to="/dashboard" className="btn-primary mt-2 py-2.5 px-5 text-sm">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const currentUserId = user?._id || user?.uid;
  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  // Scoped metrics for structured sidebar badges, topbar status, and Overview KPIs
  const myTasks = tasks.filter((t) => taskService.isTaskAssignedToUser(t, currentUserId));
  const myDoneTasks = myTasks.filter((t) => t.status === 'Done');
  const myPendingTasks = myTasks.filter((t) => t.status !== 'Done');

  const kpiTasksTotal = isLeader ? tasks.length : myTasks.length;
  const kpiTasksDone = isLeader ? tasks.filter((t) => t.status === 'Done').length : myDoneTasks.length;
  const kpiTasksPending = kpiTasksTotal - kpiTasksDone;
  const tasksCompletionPct = kpiTasksTotal > 0 ? Math.round((kpiTasksDone / kpiTasksTotal) * 100) : 0;

  const overdueTasks = (isLeader ? tasks : myTasks).filter(
    (t) => t.status !== 'Done' && t.due_date && String(t.due_date).slice(0, 10) < todayKey
  );

  const activeProspects = prospects.filter(
    (p) =>
      (isLeader || !p.owner || p.owner === currentUserId) &&
      !CLOSED_PROSPECT_STAGES.has(p.stage || p.status)
  );
  const dueFollowUps = activeProspects.filter(
    (p) => p.nextDate && String(p.nextDate).slice(0, 10) <= todayKey
  );
  const overdueFollowUps = activeProspects.filter(
    (p) => p.nextDate && String(p.nextDate).slice(0, 10) < todayKey
  );

  const completedLessonsCount = lessons.filter((l) => l.isCompletedForMe).length;
  const remainingLessonsCount = Math.max(0, lessons.length - completedLessonsCount);
  const trainingPct = lessons.length > 0 ? Math.round((completedLessonsCount / lessons.length) * 100) : 0;

  // Combined personal progress for the Sidebar Progress Card
  const progressDone = myDoneTasks.length + completedLessonsCount;
  const progressTotal = myTasks.length + lessons.length;
  const overallPct = progressTotal > 0 ? Math.round((progressDone / progressTotal) * 100) : 0;

  const dailyGoals = goals.filter((g) => g.period === 'Daily');
  const completedDailyGoals = dailyGoals.filter((g) => (g.current || 0) >= (g.target || 1));

  // Priority tasks list for Overview (personal pending first, fallback to team pending for Leaders)
  const prioritySource = myPendingTasks.length > 0 ? myPendingTasks : isLeader ? tasks.filter((t) => t.status !== 'Done') : [];
  const priorityTasks = [...prioritySource]
    .sort((a, b) => {
      const aDate = a.due_date ? String(a.due_date).slice(0, 10) : '9999-12-31';
      const bDate = b.due_date ? String(b.due_date).slice(0, 10) : '9999-12-31';
      return aDate.localeCompare(bDate);
    })
    .slice(0, 5);

  const recentAnnouncements = announcements.slice(0, 2);
  const myDayBadge = myPendingTasks.length + dueFollowUps.length;
  const activeViewTitle = VIEW_META[activeTab]?.title || workspace.name;
  const userInitial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  const handleToggleTaskDone = async (task) => {
    const taskId = task._id || task.id;
    if (!taskId || togglingTaskId === taskId) return;
    setTogglingTaskId(taskId);
    try {
      const nextStatus = task.status === 'Done' ? 'Todo' : 'Done';
      await taskService.updateTask(taskId, { status: nextStatus });
    } catch (err) {
      console.error('Failed to update task status:', err);
    } finally {
      setTogglingTaskId(null);
    }
  };

  const quickActions = [
    {
      tab: 'MyDay',
      label: 'My Day',
      desc: 'Today’s focus plan',
      icon: Sun,
      tone: 'bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-600'
    },
    {
      tab: 'Prospects',
      label: 'Prospects CRM',
      desc: `${activeProspects.length} active leads`,
      icon: Target,
      tone: 'bg-sky-500/15 text-sky-400 light:bg-sky-50 light:text-sky-600'
    },
    {
      tab: 'Feed',
      label: 'Official Feed',
      desc: 'Flyers & updates',
      icon: FileText,
      tone: 'bg-blue-500/15 text-blue-400 light:bg-blue-50 light:text-blue-600'
    },
    {
      tab: 'Learn',
      label: 'Learn Library',
      desc: `${lessons.length} training files`,
      icon: BookOpen,
      tone: 'bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-600'
    },
    {
      tab: 'Calendar',
      label: 'Activity Calendar',
      desc: 'Tasks & follow-ups',
      icon: Calendar,
      tone: 'bg-violet-500/15 text-violet-400 light:bg-violet-50 light:text-violet-600'
    },
    {
      tab: 'Goals',
      label: 'Goals & Notes',
      desc: 'Private targets',
      icon: Flag,
      tone: 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-600'
    }
  ];

  return (
    <div className="layout bg-app-bg">
      {mobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Structured Sticky Sidebar (268px desktop, slide-over drawer mobile) */}
      <aside className={`sidebar md:w-[268px] ${mobileMenuOpen ? 'open' : ''}`}>
        {/* Brand & Workspace Header */}
        <div className="px-4 py-4 border-b border-app-border flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-app-primary text-white flex-center font-bold text-base shrink-0">
            {workspace.name ? workspace.name.charAt(0).toUpperCase() : 'W'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm text-app-text truncate">{workspace.name}</div>
            <div className="text-[11px] text-app-muted flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>{workspace.plan || 'Start'} Plan</span>
            </div>
          </div>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Progress Card (from TaskFlow spec) */}
        <div className="px-3.5 pt-3.5">
          <div className="rounded-xl bg-app-bg light:bg-slate-50 border border-app-border p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                My Progress
              </span>
              <span className="text-sm font-bold text-app-text font-mono">{overallPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-app-primary transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <p className="text-xs text-app-muted mt-2">
              {progressDone} of {progressTotal} tasks &amp; lessons done
            </p>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-5 overflow-y-auto">
          <div className="flex flex-col gap-0.5">
            <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-app-muted">
              Daily Focus
            </div>
            <NavButton
              active={activeTab === 'Overview'}
              icon={LayoutTemplate}
              label="Overview"
              onClick={() => selectTab('Overview')}
            />
            <NavButton
              active={activeTab === 'MyDay'}
              icon={Sun}
              label="My Day"
              badge={myDayBadge}
              badgeTone={overdueFollowUps.length > 0 ? 'amber' : 'neutral'}
              onClick={() => selectTab('MyDay')}
            />
            <NavButton
              active={activeTab === 'Tasks'}
              icon={CheckSquare}
              label="Tasks"
              badge={kpiTasksPending}
              badgeTone={overdueTasks.length > 0 ? 'danger' : 'neutral'}
              onClick={() => selectTab('Tasks')}
            />
            <NavButton
              active={activeTab === 'Prospects'}
              icon={Target}
              label="Prospects"
              badge={dueFollowUps.length > 0 ? dueFollowUps.length : activeProspects.length}
              badgeTone={overdueFollowUps.length > 0 ? 'danger' : dueFollowUps.length > 0 ? 'amber' : 'neutral'}
              onClick={() => selectTab('Prospects')}
            />
            <NavButton
              active={activeTab === 'Calendar'}
              icon={Calendar}
              label="Activity Calendar"
              onClick={() => selectTab('Calendar')}
            />
            <NavButton
              active={activeTab === 'Goals'}
              icon={Flag}
              label="Goals & Notes"
              onClick={() => selectTab('Goals')}
            />
            <NavButton
              active={activeTab === 'MyPerformance'}
              icon={TrendingUp}
              label="My Performance"
              onClick={() => selectTab('MyPerformance')}
            />
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-app-muted">
              Team &amp; Resources
            </div>
            <NavButton
              active={activeTab === 'Feed'}
              icon={FileText}
              label="Official Feed"
              onClick={() => selectTab('Feed')}
            />
            <NavButton
              active={activeTab === 'Announcements'}
              icon={Bell}
              label="Announcements"
              badge={announcements.length}
              onClick={() => selectTab('Announcements')}
            />
            <NavButton
              active={activeTab === 'Learn'}
              icon={BookOpen}
              label="Learn Library"
              badge={remainingLessonsCount}
              onClick={() => selectTab('Learn')}
            />
            <NavButton
              active={activeTab === 'Team'}
              icon={Users}
              label="Team Roster"
              badge={teamMembers.length}
              onClick={() => selectTab('Team')}
            />
            {isLeader && (
              <NavButton
                active={activeTab === 'Progress'}
                icon={UserCircle}
                label="Team Progress"
                onClick={() => selectTab('Progress')}
              />
            )}
          </div>
        </nav>

        {/* Footer: User Chip + Settings + Back to Workspaces */}
        <div className="p-3 border-t border-app-border flex flex-col gap-1">
          <div className="flex items-center gap-2.5 px-2.5 py-2 mb-1 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border">
            <div className="w-7 h-7 rounded-full bg-blue-500/20 text-sky-400 light:bg-blue-100 light:text-blue-700 flex-center text-xs font-bold shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-app-text truncate">
                {user?.name || 'Member'}
              </div>
              <div className="text-[11px] text-app-muted truncate">{user?.role || 'Member'}</div>
            </div>
          </div>

          {user?.role === 'Leader' && (
            <Link
              to="/settings"
              className="nav-item py-2 px-3 text-sm"
              onClick={() => setMobileMenuOpen(false)}
            >
              <SettingsIcon size={16} /> Settings
            </Link>
          )}
          <Link
            to="/dashboard"
            className="nav-item py-2 px-3 text-sm"
            onClick={() => setMobileMenuOpen(false)}
          >
            <ArrowLeft size={16} /> All Workspaces
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="topbar bg-app-surface light:bg-white">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg md:text-xl font-bold text-app-text leading-tight truncate">
                {activeViewTitle}
              </h1>
              <p className="text-xs text-app-muted mt-0.5 truncate">
                <span>{workspace.name}</span>
                <span className="mx-1.5">·</span>
                <span>{kpiTasksPending} pending</span>
                {overdueTasks.length > 0 && (
                  <>
                    <span className="mx-1.5">·</span>
                    <span className="text-rose-400 light:text-rose-600 font-semibold">
                      {overdueTasks.length} overdue
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationCentre
              workspaceId={id}
              userId={currentUserId}
              onNavigateTab={selectTab}
            />
            <ThemeToggle />
            {isLeader && (
              <button
                type="button"
                className="btn-primary py-2 px-3.5 text-xs md:text-sm whitespace-nowrap shrink-0"
                onClick={() => selectTab('Team')}
              >
                <UserPlus size={15} />
                <span className="hidden sm:inline">Invite</span>
              </button>
            )}
          </div>
        </header>

        <div className="content-area">
          {activeTab === 'Overview' && (
            <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
              {/* 4 Structured KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                <button
                  type="button"
                  onClick={() => selectTab('Team')}
                  className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-sky-500 p-4 md:p-5 transition-colors hover:border-sky-500 light:shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-app-muted mb-2">
                    <span className="flex items-center gap-1.5 text-sky-400 light:text-sky-600">
                      <Users size={15} /> Team
                    </span>
                    <ArrowUpRight size={14} className="text-app-muted" />
                  </div>
                  <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                    {teamMembers.length}
                  </div>
                  <div className="text-xs text-app-muted mt-1.5">Active roster members</div>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('Tasks')}
                  className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-blue-500 p-4 md:p-5 transition-colors hover:border-blue-500 light:shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-app-muted mb-2">
                    <span className="flex items-center gap-1.5 text-sky-400 light:text-blue-600">
                      <CheckSquare size={15} /> {isLeader ? 'Team Tasks' : 'My Tasks'}
                    </span>
                    <ArrowUpRight size={14} className="text-app-muted" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                      {kpiTasksDone}
                    </span>
                    <span className="text-sm text-app-muted font-mono">/ {kpiTasksTotal}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-app-tertiary light:bg-slate-200 mt-2.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${tasksCompletionPct}%` }}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('Prospects')}
                  className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-amber-500 p-4 md:p-5 transition-colors hover:border-amber-500 light:shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-app-muted mb-2">
                    <span className="flex items-center gap-1.5 text-amber-400 light:text-amber-600">
                      <Target size={15} /> Prospects
                    </span>
                    <ArrowUpRight size={14} className="text-app-muted" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                      {activeProspects.length}
                    </span>
                    {dueFollowUps.length > 0 && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          overdueFollowUps.length > 0
                            ? 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700'
                            : 'bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700'
                        }`}
                      >
                        {dueFollowUps.length} due
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-app-muted mt-1.5">
                    {overdueFollowUps.length > 0
                      ? `${overdueFollowUps.length} overdue follow-up${overdueFollowUps.length === 1 ? '' : 's'}`
                      : 'Active leads in pipeline'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('Learn')}
                  className="text-left bg-app-surface light:bg-white rounded-2xl border border-app-border border-t-[3px] border-t-emerald-500 p-4 md:p-5 transition-colors hover:border-emerald-500 light:shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-app-muted mb-2">
                    <span className="flex items-center gap-1.5 text-emerald-400 light:text-emerald-600">
                      <BookOpen size={15} /> Training
                    </span>
                    <ArrowUpRight size={14} className="text-app-muted" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                      {trainingPct}%
                    </span>
                    <span className="text-xs text-app-muted font-mono">
                      {completedLessonsCount}/{lessons.length}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-app-tertiary light:bg-slate-200 mt-2.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${trainingPct}%` }}
                    />
                  </div>
                </button>
              </div>

              {/* 2-Column Actionable Snapshot */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
                {/* Left Column: Priority Tasks + Recent Announcements */}
                <div className="flex flex-col gap-5">
                  <section className="bg-app-surface light:bg-white rounded-2xl border border-app-border p-4 md:p-5 light:shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="text-base font-bold text-app-text">Priority Tasks</h2>
                        <p className="text-xs text-app-muted mt-0.5">
                          {priorityTasks.length > 0
                            ? `${priorityTasks.length} upcoming item${priorityTasks.length === 1 ? '' : 's'} sorted by due date`
                            : 'All caught up on assigned action items'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectTab('Tasks')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline shrink-0"
                      >
                        View all <ChevronRight size={14} />
                      </button>
                    </div>

                    {priorityTasks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-app-border bg-app-bg light:bg-slate-50 p-6 text-center">
                        <CheckSquare size={22} className="mx-auto text-emerald-400 light:text-emerald-600 mb-2" />
                        <p className="text-sm font-medium text-app-text">No pending tasks right now</p>
                        <p className="text-xs text-app-muted mt-1">
                          Open the Tasks tab to review completed work{isLeader ? ' or assign new action items.' : '.'}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {priorityTasks.map((task) => {
                          const taskId = task._id || task.id;
                          const dueBadge = getDueBadge(task.due_date, todayKey);
                          const isBusy = togglingTaskId === taskId;
                          return (
                            <div
                              key={taskId}
                              className="flex items-start gap-3 p-3 rounded-xl border border-app-border bg-app-bg light:bg-slate-50/70 transition-colors hover:border-app-primary"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleTaskDone(task)}
                                disabled={isBusy}
                                aria-label={`Mark "${task.title}" complete`}
                                className="mt-0.5 text-app-muted hover:text-emerald-400 light:hover:text-emerald-600 transition-colors shrink-0 disabled:opacity-50"
                              >
                                <Circle size={18} />
                              </button>
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  onClick={() => selectTab('Tasks')}
                                  className="text-left text-sm font-medium text-app-text hover:text-sky-400 light:hover:text-blue-600 transition-colors block w-full truncate"
                                >
                                  {task.title}
                                </button>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700">
                                    {getScopeLabel(task)}
                                  </span>
                                  {dueBadge && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${dueBadge.className}`}>
                                      <Clock size={11} /> {dueBadge.label}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="bg-app-surface light:bg-white rounded-2xl border border-app-border p-4 md:p-5 light:shadow-sm">
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <h2 className="text-base font-bold text-app-text flex items-center gap-2">
                        <Bell size={16} className="text-sky-400 light:text-blue-600" />
                        Recent Announcements
                      </h2>
                      <button
                        type="button"
                        onClick={() => selectTab('Announcements')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline shrink-0"
                      >
                        See all <ChevronRight size={14} />
                      </button>
                    </div>

                    {recentAnnouncements.length === 0 ? (
                      <p className="text-xs text-app-muted py-3">
                        No announcements posted yet. Leadership broadcasts will appear here.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {recentAnnouncements.map((item) => (
                          <button
                            key={item._id || item.id}
                            type="button"
                            onClick={() => selectTab('Announcements')}
                            className="text-left p-3 rounded-xl border border-app-border bg-app-bg light:bg-slate-50/70 hover:border-app-primary transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-sm font-semibold text-app-text truncate">
                                {item.title}
                              </span>
                              <span className="text-[11px] text-app-muted shrink-0">
                                {formatFirestoreDate(item.createdAt, 'Recent')}
                              </span>
                            </div>
                            <p className="text-xs text-app-muted line-clamp-2">{item.body}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Right Column: Progress Breakdown + Quick Access Grid */}
                <div className="flex flex-col gap-5">
                  <section className="bg-app-surface light:bg-white rounded-2xl border border-app-border p-4 md:p-5 light:shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-app-text">Progress Summary</h2>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700 font-mono">
                        {overallPct}% overall
                      </span>
                    </div>

                    <div className="flex flex-col gap-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-app-text">
                            {isLeader ? 'Team Tasks' : 'My Tasks'}
                          </span>
                          <span className="text-app-muted font-mono">
                            {kpiTasksDone}/{kpiTasksTotal} ({tasksCompletionPct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all duration-300"
                            style={{ width: `${tasksCompletionPct}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-app-text">Learning Library</span>
                          <span className="text-app-muted font-mono">
                            {completedLessonsCount}/{lessons.length} ({trainingPct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${trainingPct}%` }}
                          />
                        </div>
                      </div>

                      {dailyGoals.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium text-app-text">Daily Goals</span>
                            <span className="text-app-muted font-mono">
                              {completedDailyGoals.length}/{dailyGoals.length}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-500 transition-all duration-300"
                              style={{
                                width: `${Math.round((completedDailyGoals.length / dailyGoals.length) * 100)}%`
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="bg-app-surface light:bg-white rounded-2xl border border-app-border p-4 md:p-5 light:shadow-sm">
                    <h2 className="text-base font-bold text-app-text mb-3.5">Quick Access</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quickActions.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            onClick={() => selectTab(item.tab)}
                            className="flex items-center gap-3 p-3 rounded-xl border border-app-border bg-app-bg light:bg-slate-50/70 text-left transition-colors hover:border-app-primary"
                          >
                            <div className={`w-9 h-9 rounded-lg flex-center shrink-0 ${item.tone}`}>
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-app-text truncate">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-app-muted truncate">{item.desc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'MyDay' && <MyDay onNavigateTab={selectTab} />}
          {activeTab === 'MyPerformance' && <MyPerformance onNavigateTab={selectTab} />}
          {activeTab === 'Goals' && <GoalsAndNotes />}
          {activeTab === 'Calendar' && <ActivityCalendar onNavigateTab={selectTab} />}
          {activeTab === 'Feed' && <Feed />}
          {activeTab === 'Tasks' && <Tasks />}
          {activeTab === 'Prospects' && <Prospects />}
          {activeTab === 'Announcements' && <Announcements />}
          {activeTab === 'Learn' && <Learn />}
          {activeTab === 'Team' && <TeamList />}
          {activeTab === 'Progress' && isLeader && <Progress />}
        </div>
      </main>
    </div>
  );
};

const WorkspaceDetail = () => {
  const { user } = useAuth();
  const { id } = useParams();
  const currentUserId = user?._id || user?.uid || null;

  return (
    <WorkspaceDataProvider workspaceId={id} currentUserId={currentUserId}>
      <WorkspaceContent user={user} id={id} />
    </WorkspaceDataProvider>
  );
};

export default WorkspaceDetail;
