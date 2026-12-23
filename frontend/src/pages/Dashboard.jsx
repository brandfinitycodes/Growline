import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Layers, Plus, Settings as SettingsIcon, LogOut, ChevronRight,
  X, Menu, Search, Flame, Shield, ArrowRight
} from 'lucide-react';
import { workspaceService } from '../services/workspaceService';
import ThemeToggle from '../components/ThemeToggle';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [creating, setCreating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();

  const isLeader = user?.role === 'Leader';
  const userInitial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  const fetchWorkspaces = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const data = await workspaceService.getWorkspaces(user._id || user.uid, user.workspace_id);
      setWorkspaces(data || []);
    } catch (error) {
      console.error('Error fetching workspaces from Firebase:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchWorkspaces();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Keyboard shortcuts from TaskFlow spec: `/` or `Ctrl/Cmd+K` focuses search, `N` opens modal, `Escape` closes modal
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape' && isModalOpen) {
        setIsModalOpen(false);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
        return;
      }

      if (isTyping || isModalOpen) return;

      if (e.key === '/' && searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      } else if (e.key.toLowerCase() === 'n' && isLeader) {
        e.preventDefault();
        setIsModalOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, isLeader]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    setCreating(true);
    try {
      const created = await workspaceService.createWorkspace(
        newWorkspaceName.trim(),
        user?._id || user?.uid
      );
      setIsModalOpen(false);
      setNewWorkspaceName('');
      navigate(`/workspace/${created.id || created._id}`);
    } catch (error) {
      console.error('Failed to create workspace:', error);
      alert(error.message || 'Failed to create workspace');
    } finally {
      setCreating(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredWorkspaces = normalizedQuery
    ? workspaces.filter((ws) => (ws.name || '').toLowerCase().includes(normalizedQuery))
    : workspaces;

  return (
    <div className="layout bg-app-bg">
      {mobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Create Workspace Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/55 z-100 flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-ws-title"
        >
          <div
            className="w-full max-w-[420px] bg-app-surface light:bg-white border border-app-border rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 id="create-ws-title" className="text-lg font-bold text-app-text">
                  Create Workspace
                </h3>
                <p className="text-xs text-app-muted mt-0.5">
                  Organize your team, tasks, prospects, and training in one hub.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-app-muted hover:bg-app-tertiary hover:text-app-text transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateWorkspace}>
              <div className="form-group">
                <label htmlFor="workspace-name-input">Workspace Name</label>
                <input
                  id="workspace-name-input"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Acme Growth Team"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-ghost flex-1 border border-app-border text-sm py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1 text-sm py-2.5"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Structured Sticky Sidebar */}
      <aside className={`sidebar md:w-[268px] ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="px-4 py-4 border-b border-app-border flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-app-primary text-white flex-center shrink-0">
            <Layers size={18} />
          </div>
          <span className="font-bold text-lg text-app-text tracking-tight">WorkFlow</span>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Profile Summary Card */}
        <div className="px-3.5 pt-3.5">
          <div className="rounded-xl bg-app-bg light:bg-slate-50 border border-app-border p-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/20 text-sky-400 light:bg-blue-100 light:text-blue-700 flex-center font-bold text-sm shrink-0">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-app-text truncate">
                  {user?.name || 'Member'}
                </div>
                <div className="text-xs text-app-muted flex items-center gap-1 mt-0.5">
                  <Shield size={11} className="text-sky-400 light:text-blue-600 shrink-0" />
                  <span>{user?.role || 'Member'}</span>
                </div>
              </div>
            </div>
            {(user?.streak_days || 0) > 0 && (
              <div className="mt-3 pt-2.5 border-t border-app-border flex items-center justify-between text-xs">
                <span className="text-app-muted">Login streak</span>
                <span className="inline-flex items-center gap-1 font-semibold text-amber-400 light:text-amber-600">
                  <Flame size={13} /> {user.streak_days} day{user.streak_days === 1 ? '' : 's'}
                </span>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
          <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-app-muted">
            Navigation
          </div>
          <Link
            to="/dashboard"
            className="nav-item active justify-between text-sm py-2.5 px-3"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="flex items-center gap-2.5">
              <Layers size={17} /> Workspaces
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold leading-none bg-blue-500/25 text-sky-300 light:bg-blue-100 light:text-blue-700">
              {workspaces.length}
            </span>
          </Link>
          {isLeader && (
            <Link
              to="/settings"
              className="nav-item text-sm py-2.5 px-3"
              onClick={() => setMobileMenuOpen(false)}
            >
              <SettingsIcon size={17} /> Settings
            </Link>
          )}
        </nav>

        <div className="p-3 border-t border-app-border">
          <button
            type="button"
            onClick={handleLogout}
            className="nav-item text-danger w-full justify-start text-sm py-2.5 px-3"
          >
            <LogOut size={17} /> Logout
          </button>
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
              <h1 className="text-lg md:text-xl font-bold text-app-text leading-tight">
                Your Workspaces
              </h1>
              <p className="text-xs text-app-muted mt-0.5">
                {workspaces.length} active
                <span className="mx-1.5">·</span>
                <span>{user?.role || 'Member'} account</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {isLeader && (
              <button
                type="button"
                className="btn-primary py-2 px-3.5 text-xs md:text-sm whitespace-nowrap"
                onClick={() => setIsModalOpen(true)}
              >
                <Plus size={16} />
                <span className="hidden sm:inline">New Workspace</span>
                <span className="sm:hidden">New</span>
              </button>
            )}
          </div>
        </header>

        <div className="content-area">
          <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
            {/* Search Toolbar when user has workspaces */}
            {!loading && workspaces.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-app-surface light:bg-white border border-app-border rounded-2xl p-3 light:shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search workspaces... ( / or Ctrl+K )"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-sm text-app-text outline-none focus:border-app-primary"
                  />
                </div>
                <div className="flex items-center gap-3 px-1">
                  {normalizedQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                  <span className="text-xs text-app-muted whitespace-nowrap">
                    Showing {filteredWorkspaces.length} of {workspaces.length}
                  </span>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex-center min-h-[220px] text-sm text-app-muted">
                Loading workspaces...
              </div>
            ) : workspaces.length === 0 ? (
              <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl py-14 px-6 flex flex-col items-center text-center light:shadow-sm">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-600 flex-center mb-5">
                  <Layers size={28} />
                </div>
                <h3 className="text-xl font-bold text-app-text mb-2">No workspaces yet</h3>
                {isLeader ? (
                  <>
                    <p className="text-sm text-app-muted max-w-sm">
                      Create your first workspace to manage your roster, daily tasks, prospects, and training library.
                    </p>
                    <button
                      type="button"
                      className="btn-primary mt-6 py-2.5 px-5 text-sm"
                      onClick={() => setIsModalOpen(true)}
                    >
                      <Plus size={18} /> Create Workspace
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-app-muted max-w-sm">
                    You haven&apos;t joined a workspace yet. Ask your team leader for your personal invite code or link.
                  </p>
                )}
              </div>
            ) : filteredWorkspaces.length === 0 ? (
              <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center">
                <p className="text-sm font-medium text-app-text">
                  No workspaces match &ldquo;{searchQuery}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline mt-2"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWorkspaces.map((ws) => (
                  <Link
                    to={`/workspace/${ws._id || ws.id}`}
                    key={ws._id || ws.id}
                    className="group bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-app-primary rounded-2xl p-5 flex flex-col gap-4 transition-colors hover:border-app-primary light:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-12 h-12 rounded-xl bg-app-primary text-white flex-center text-xl font-bold shrink-0">
                        {ws.name ? ws.name.charAt(0).toUpperCase() : 'W'}
                      </div>
                      <ChevronRight
                        size={18}
                        className="text-app-muted group-hover:text-sky-400 light:group-hover:text-blue-600 transition-colors mt-1"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-app-text truncate mb-2">{ws.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700">
                          {ws.plan || 'Start'} Plan
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {ws.status || 'Active'}
                        </span>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-app-border flex items-center justify-between text-xs font-medium text-app-muted group-hover:text-app-text transition-colors">
                      <span>Open workspace</span>
                      <ArrowRight size={14} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
