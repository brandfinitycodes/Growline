import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Plus, CheckCircle2, Circle, Clock, Users, Trash2, Search, X, CheckSquare
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { taskService } from '../../services/taskService';
import { formatFirestoreDate } from '../../utils/formatters';

const getLocalTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const Tasks = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const { tasks, teamMembers, tasksLoading: loading } = useWorkspaceData();

  const [view, setView] = useState('my-tasks'); // 'my-tasks' | 'team-tasks'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'overdue' | 'done'
  const [sortBy, setSortBy] = useState('due'); // 'due' | 'newest' | 'title'
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [todayKey] = useState(getLocalTodayKey);
  const searchInputRef = useRef(null);

  const [newTask, setNewTask] = useState({
    title: '',
    note: '',
    dueDate: '',
    assignMode: 'everyone', // 'everyone' | 'member_and_downline' | 'downline' | 'single'
    rootMemberId: '',
    downlineTargetId: 'all_downline',
    singleMemberId: ''
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape' && showCreateForm) {
        setShowCreateForm(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
        return;
      }
      if (!isTyping && e.key === '/' && searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateForm]);

  // Compute all downline members (BFS) under a given member ID
  const getDownlineMembers = (rootId) => {
    if (!rootId) return [];
    const rootStr = rootId.toString();
    const visited = new Set([rootStr]);
    const queue = [rootStr];
    const result = [];

    while (queue.length > 0) {
      const current = queue.shift();
      for (const m of teamMembers) {
        const mid = (m._id || m.id)?.toString();
        const sponsorId = m.sponsor_id?.toString();
        if (mid && sponsorId === current && !visited.has(mid)) {
          visited.add(mid);
          result.push(m);
          queue.push(mid);
        }
      }
    }
    return result;
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim() || !newTask.dueDate) return;

    let assigned_to = null;
    let assigned_to_ids = null;
    let assigned_scope = 'everyone';
    let assigned_root_id = null;
    let assigned_root_name = null;

    if (newTask.assignMode === 'single') {
      if (!newTask.singleMemberId) {
        alert('Please select a member.');
        return;
      }
      assigned_to = newTask.singleMemberId;
      assigned_to_ids = [newTask.singleMemberId];
      assigned_scope = 'single';
    } else if (newTask.assignMode === 'member_and_downline') {
      if (!newTask.rootMemberId) {
        alert('Please select a member.');
        return;
      }
      const rootMember = teamMembers.find((m) => (m._id || m.id)?.toString() === newTask.rootMemberId);
      const downline = getDownlineMembers(newTask.rootMemberId);
      const ids = [newTask.rootMemberId, ...downline.map((m) => (m._id || m.id)?.toString())].filter(Boolean);
      assigned_to = ids.length === 1 ? ids[0] : null;
      assigned_to_ids = ids;
      assigned_scope = 'member_and_downline';
      assigned_root_id = newTask.rootMemberId;
      assigned_root_name = rootMember?.name || 'Member';
    } else if (newTask.assignMode === 'downline') {
      if (!newTask.rootMemberId) {
        alert('Please select a member whose downline should receive this task.');
        return;
      }
      const rootMember = teamMembers.find((m) => (m._id || m.id)?.toString() === newTask.rootMemberId);
      const downline = getDownlineMembers(newTask.rootMemberId);

      if (newTask.downlineTargetId && newTask.downlineTargetId !== 'all_downline') {
        assigned_to = newTask.downlineTargetId;
        assigned_to_ids = [newTask.downlineTargetId];
        assigned_scope = 'single';
        assigned_root_id = newTask.rootMemberId;
        assigned_root_name = rootMember?.name || 'Member';
      } else {
        if (downline.length === 0) {
          alert(`${rootMember?.name || 'This member'} does not have any downline members yet.`);
          return;
        }
        const ids = downline.map((m) => (m._id || m.id)?.toString()).filter(Boolean);
        assigned_to = ids.length === 1 ? ids[0] : null;
        assigned_to_ids = ids;
        assigned_scope = 'downline';
        assigned_root_id = newTask.rootMemberId;
        assigned_root_name = rootMember?.name || 'Member';
      }
    }

    try {
      setSubmitting(true);
      await taskService.createTask(
        {
          title: newTask.title.trim(),
          description: newTask.note.trim(),
          due_date: newTask.dueDate,
          workspace_id: workspaceId,
          assigned_to,
          assigned_to_ids,
          assigned_scope,
          assigned_root_id,
          assigned_root_name
        },
        user?._id || user?.uid
      );

      setShowCreateForm(false);
      setNewTask({
        title: '',
        note: '',
        dueDate: '',
        assignMode: 'everyone',
        rootMemberId: '',
        downlineTargetId: 'all_downline',
        singleMemberId: ''
      });
    } catch (error) {
      console.error('Failed to create task:', error);
      alert(error.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTaskDone = async (task) => {
    try {
      const newStatus = task.status === 'Done' ? 'Todo' : 'Done';
      await taskService.updateTask(task._id || task.id, { status: newStatus });
    } catch (error) {
      console.error('Failed to toggle task:', error);
    }
  };

  const handleDeleteTask = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await taskService.deleteTask(id);
    } catch (error) {
      console.error('Failed to delete task:', error);
      alert(error.message || 'Failed to delete task');
    }
  };

  const getDueState = (dateString) => {
    if (!dateString) return null;
    const normalized = String(dateString).slice(0, 10);
    if (normalized < todayKey) return 'overdue';
    if (normalized === todayKey) return 'today';
    return 'upcoming';
  };

  const currentUserId = (user?._id || user?.uid || user?.id)?.toString();
  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  const getAssigneeText = (task) => {
    if (!task) return 'Everyone';
    if (task.assigned_scope === 'member_and_downline' && task.assigned_root_name) {
      const count = task.assigned_to_ids?.length || 1;
      return `${task.assigned_root_name} + Downline (${count})`;
    }
    if (task.assigned_scope === 'downline' && task.assigned_root_name) {
      const count = task.assigned_to_ids?.length || 0;
      return `${task.assigned_root_name}'s Downline (${count})`;
    }
    const targetId =
      Array.isArray(task.assigned_to_ids) && task.assigned_to_ids.length === 1
        ? task.assigned_to_ids[0]
        : task.assigned_to;
    if (!targetId) return 'Everyone';
    const assignedId = typeof targetId === 'object' ? targetId._id || targetId.id : targetId;
    if (assignedId?.toString() === currentUserId) return 'You';
    const member = teamMembers.find((m) => (m._id || m.id)?.toString() === assignedId?.toString());
    return member?.name || member?.email || 'Member';
  };

  const scopedTasks = tasks.filter((task) => {
    if (view === 'team-tasks') return true;
    return taskService.isTaskAssignedToUser(task, currentUserId);
  });

  const doneCount = scopedTasks.filter((t) => t.status === 'Done').length;
  const pendingCount = scopedTasks.length - doneCount;
  const overdueCount = scopedTasks.filter((t) => t.status !== 'Done' && getDueState(t.due_date) === 'overdue').length;
  const completionPct = scopedTasks.length > 0 ? Math.round((doneCount / scopedTasks.length) * 100) : 0;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTasks = scopedTasks
    .filter((task) => {
      const isDone = task.status === 'Done';
      if (statusFilter === 'pending' && isDone) return false;
      if (statusFilter === 'done' && !isDone) return false;
      if (statusFilter === 'overdue' && (isDone || getDueState(task.due_date) !== 'overdue')) return false;

      if (normalizedQuery) {
        const haystack = `${task.title || ''} ${task.description || ''} ${getAssigneeText(task)}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return true;
    })
    .sort((a, b) => {
      const aDone = a.status === 'Done' ? 1 : 0;
      const bDone = b.status === 'Done' ? 1 : 0;
      if (sortBy === 'title') {
        if (aDone !== bDone) return aDone - bDone;
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'newest') {
        if (aDone !== bDone) return aDone - bDone;
        return 0; // already newest-first from taskService
      }
      // default: 'due' (active before done, earliest due date first)
      if (aDone !== bDone) return aDone - bDone;
      const aDate = a.due_date ? String(a.due_date).slice(0, 10) : '9999-12-31';
      const bDate = b.due_date ? String(b.due_date).slice(0, 10) : '9999-12-31';
      return aDate.localeCompare(bDate);
    });

  const hasFilters = Boolean(normalizedQuery) || statusFilter !== 'all' || sortBy !== 'due';

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {isLeader && (
            <div className="inline-flex bg-app-surface light:bg-white rounded-xl p-1 border border-app-border">
              <button
                type="button"
                onClick={() => setView('my-tasks')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  view === 'my-tasks'
                    ? 'bg-app-primary text-white'
                    : 'text-app-muted hover:text-app-text'
                }`}
              >
                My Tasks
              </button>
              <button
                type="button"
                onClick={() => setView('team-tasks')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  view === 'team-tasks'
                    ? 'bg-app-primary text-white'
                    : 'text-app-muted hover:text-app-text'
                }`}
              >
                Team Tasks
              </button>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-app-muted">
            <span className="font-semibold text-app-text font-mono">{completionPct}%</span>
            <span>complete</span>
            <span>·</span>
            <span>{pendingCount} pending</span>
            {overdueCount > 0 && (
              <>
                <span>·</span>
                <span className="text-rose-400 light:text-rose-600 font-semibold">
                  {overdueCount} overdue
                </span>
              </>
            )}
          </div>
        </div>

        {isLeader && (
          <button
            type="button"
            className="btn-primary py-2 px-4 text-sm self-start sm:self-auto"
            onClick={() => setShowCreateForm((v) => !v)}
          >
            {showCreateForm ? <X size={16} /> : <Plus size={16} />}
            {showCreateForm ? 'Close Form' : 'Assign Task'}
          </button>
        )}
      </div>

      {/* Slim Completion Bar */}
      <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 light:shadow-sm">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-app-text">
            {view === 'team-tasks' ? 'Workspace Task Progress' : 'Your Task Progress'}
          </span>
          <span className="text-app-muted font-mono">
            {doneCount} of {scopedTasks.length} completed
          </span>
        </div>
        <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-app-primary transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Create Task Card (preserves all 4 downline scopes) */}
      {showCreateForm && isLeader && (
        <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-app-primary rounded-2xl p-5 md:p-6 light:shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-app-text">Assign New Task</h3>
              <p className="text-xs text-app-muted mt-0.5">
                Target everyone, a single member, or any member&apos;s downline branch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="Close form"
              className="p-1.5 rounded-lg text-app-muted hover:bg-app-tertiary hover:text-app-text"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleCreateTask} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group mb-0 md:col-span-2">
                <label htmlFor="task-title-input">Task Title</label>
                <input
                  id="task-title-input"
                  type="text"
                  className="input-field py-2.5 text-sm"
                  placeholder="e.g. Call 3 prospects before Saturday meeting"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group mb-0 md:col-span-2">
                <label htmlFor="task-note-input">Note / Instructions (Optional)</label>
                <textarea
                  id="task-note-input"
                  className="input-field py-2.5 text-sm min-h-[76px]"
                  placeholder="Details, scripts, or guidance for this task..."
                  value={newTask.note}
                  onChange={(e) => setNewTask({ ...newTask, note: e.target.value })}
                />
              </div>

              <div className="form-group mb-0">
                <label htmlFor="task-due-input">Due Date</label>
                <input
                  id="task-due-input"
                  type="date"
                  className="input-field py-2.5 text-sm"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                  required
                />
              </div>

              <div className="form-group mb-0">
                <label htmlFor="task-scope-select">Assign Scope</label>
                <select
                  id="task-scope-select"
                  className="input-field py-2.5 text-sm"
                  value={newTask.assignMode}
                  onChange={(e) =>
                    setNewTask({
                      ...newTask,
                      assignMode: e.target.value,
                      rootMemberId: '',
                      downlineTargetId: 'all_downline',
                      singleMemberId: ''
                    })
                  }
                >
                  <option value="everyone">Everyone in workspace</option>
                  <option value="member_and_downline">Member + Their Downline</option>
                  <option value="downline">Only Downline of a Member</option>
                  <option value="single">Single Member</option>
                </select>
              </div>
            </div>

            {(newTask.assignMode === 'member_and_downline' || newTask.assignMode === 'downline') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group mb-0">
                  <label>
                    {newTask.assignMode === 'member_and_downline'
                      ? 'Select Member (includes their downline)'
                      : 'Select Member (to pick their downline)'}
                  </label>
                  <select
                    className="input-field py-2.5 text-sm"
                    value={newTask.rootMemberId}
                    onChange={(e) =>
                      setNewTask({
                        ...newTask,
                        rootMemberId: e.target.value,
                        downlineTargetId: 'all_downline'
                      })
                    }
                    required
                  >
                    <option value="">-- Choose a member --</option>
                    {teamMembers.map((m) => {
                      const mid = (m._id || m.id)?.toString();
                      const dlCount = getDownlineMembers(mid).length;
                      return (
                        <option key={mid} value={mid}>
                          {m.name} ({m.role || 'Member'}) — {dlCount} in downline
                        </option>
                      );
                    })}
                  </select>
                </div>

                {newTask.assignMode === 'downline' && newTask.rootMemberId && (() => {
                  const downlineList = getDownlineMembers(newTask.rootMemberId);
                  return (
                    <div className="form-group mb-0">
                      <label>Downline Target</label>
                      <select
                        className="input-field py-2.5 text-sm"
                        value={newTask.downlineTargetId}
                        onChange={(e) => setNewTask({ ...newTask, downlineTargetId: e.target.value })}
                      >
                        <option value="all_downline">
                          All downline members ({downlineList.length})
                        </option>
                        {downlineList.map((dm) => {
                          const dmid = (dm._id || dm.id)?.toString();
                          return (
                            <option key={dmid} value={dmid}>
                              Only {dm.name} ({dm.role || 'Member'})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  );
                })()}
              </div>
            )}

            {newTask.assignMode === 'single' && (
              <div className="form-group mb-0">
                <label>Select Single Member</label>
                <select
                  className="input-field py-2.5 text-sm"
                  value={newTask.singleMemberId}
                  onChange={(e) => setNewTask({ ...newTask, singleMemberId: e.target.value })}
                  required
                >
                  <option value="">-- Choose a member --</option>
                  {teamMembers.map((m) => {
                    const mid = (m._id || m.id)?.toString();
                    return (
                      <option key={mid} value={mid}>
                        {m.name} ({m.role || 'Member'})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-app-border">
              <button
                type="button"
                className="btn-ghost py-2 px-4 text-sm border border-app-border"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary py-2 px-5 text-sm" disabled={submitting}>
                {submitting ? 'Assigning...' : 'Assign Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search, Filter & Sort Toolbar (TaskFlow pattern) */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5 bg-app-surface light:bg-white border border-app-border rounded-2xl p-3 light:shadow-sm">
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks or assignees... ( / or Ctrl+K )"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-sm text-app-text outline-none focus:border-app-primary"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs font-medium text-app-text outline-none focus:border-app-primary"
          >
            <option value="all">All Status ({scopedTasks.length})</option>
            <option value="pending">Pending ({pendingCount})</option>
            <option value="overdue">Overdue ({overdueCount})</option>
            <option value="done">Done ({doneCount})</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort tasks"
            className="px-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs font-medium text-app-text outline-none focus:border-app-primary"
          >
            <option value="due">Sort: Due Date</option>
            <option value="newest">Sort: Newest</option>
            <option value="title">Sort: A–Z</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setSortBy('due');
              }}
              className="px-2.5 py-2 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Tasks List */}
      <div className="flex flex-col gap-3">
        {loading ? (
          <div className="flex-center py-12 text-sm text-app-muted">Loading tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-600 flex-center mb-3">
              <CheckSquare size={22} />
            </div>
            <p className="text-sm font-semibold text-app-text">
              {hasFilters
                ? 'No tasks match your current filters'
                : `No tasks in ${view === 'my-tasks' ? 'your list' : 'the workspace'} yet`}
            </p>
            <p className="text-xs text-app-muted mt-1">
              {hasFilters
                ? 'Try clearing your search or changing the status filter.'
                : isLeader
                  ? 'Click "Assign Task" to create a task for your team.'
                  : 'New tasks from leadership will appear here automatically.'}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const taskId = task._id || task.id;
            const isDone = task.status === 'Done';
            const dueState = !isDone ? getDueState(task.due_date) : null;
            const overdue = dueState === 'overdue';
            const dueToday = dueState === 'today';

            return (
              <div
                key={taskId}
                className={`flex items-start gap-3.5 bg-app-surface light:bg-white rounded-2xl p-4 md:p-5 border transition-colors light:shadow-sm ${
                  overdue
                    ? 'border-rose-500/60 light:border-rose-300'
                    : 'border-app-border hover:border-app-primary'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleTaskDone(task)}
                  aria-label={isDone ? 'Mark as Todo' : 'Mark as Done'}
                  className={`mt-0.5 shrink-0 transition-colors ${
                    isDone
                      ? 'text-emerald-400 light:text-emerald-600'
                      : 'text-app-muted hover:text-emerald-400 light:hover:text-emerald-600'
                  }`}
                >
                  {isDone ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`text-sm md:text-base font-semibold leading-snug ${
                        isDone ? 'line-through text-app-muted' : 'text-app-text'
                      }`}
                    >
                      {task.title}
                    </h3>
                    {isLeader && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(taskId)}
                        title="Delete Task"
                        aria-label={`Delete task ${task.title}`}
                        className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors shrink-0"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  {task.description && (
                    <p className="text-xs md:text-sm text-app-muted mt-1.5 whitespace-pre-wrap leading-relaxed">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700'
                          : 'bg-app-tertiary text-app-muted light:bg-slate-100 light:text-slate-600'
                      }`}
                    >
                      {task.status || 'Todo'}
                    </span>

                    {task.due_date && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          overdue
                            ? 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700'
                            : dueToday
                              ? 'bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700'
                              : 'bg-app-tertiary text-app-muted light:bg-slate-100 light:text-slate-600'
                        }`}
                      >
                        <Clock size={11} />
                        {overdue
                          ? `Overdue · ${formatFirestoreDate(task.due_date)}`
                          : dueToday
                            ? 'Due Today'
                            : formatFirestoreDate(task.due_date)}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700">
                      <Users size={11} /> {getAssigneeText(task)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Tasks;
