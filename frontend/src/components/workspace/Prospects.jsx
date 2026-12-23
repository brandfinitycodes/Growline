import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Target, Plus, MessageCircle, Calendar, MapPin, User, Trash2, X, Bell, Search
} from 'lucide-react';
import { prospectService } from '../../services/prospectService';
import { formatFirestoreDate } from '../../utils/formatters';

const STAGES = ['New', 'Contacted', 'Meeting', 'Thinking', 'Joined', 'Lost'];

const STAGE_STYLES = {
  New: 'bg-app-tertiary text-app-muted light:bg-slate-100 light:text-slate-700',
  Contacted: 'bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700',
  Meeting: 'bg-violet-500/15 text-violet-400 light:bg-violet-50 light:text-violet-700',
  Thinking: 'bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700',
  Joined: 'bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700',
  Lost: 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700'
};

const getLocalTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const Prospects = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const { prospects, prospectsLoading: loading } = useWorkspaceData();

  const [view, setView] = useState('my-list'); // 'my-list' | 'team-list'
  const [followUpFilter, setFollowUpFilter] = useState('all'); // 'all' | 'due' | 'upcoming'
  const [stageFilter, setStageFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [todayKey] = useState(getLocalTodayKey);
  const searchInputRef = useRef(null);

  const [newProspect, setNewProspect] = useState({
    name: '', mobile: '', city: '', source: '', stage: 'New', nextDate: '', note: ''
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && showAddModal) {
        setShowAddModal(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (searchInputRef.current) {
          e.preventDefault();
          searchInputRef.current.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  const handleAddProspect = async (e) => {
    e.preventDefault();
    if (!newProspect.name.trim() || !newProspect.mobile.trim()) return;

    try {
      setSubmitting(true);
      await prospectService.addProspect(
        {
          ...newProspect,
          workspace_id: workspaceId
        },
        user?._id || user?.uid || user?.id,
        user?.name || 'Member'
      );

      setShowAddModal(false);
      setNewProspect({ name: '', mobile: '', city: '', source: '', stage: 'New', nextDate: '', note: '' });
    } catch (error) {
      console.error('Failed to add prospect:', error);
      alert(error.message || 'Failed to add prospect');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStageChange = async (prospectId, newStage) => {
    try {
      await prospectService.updateProspect(prospectId, { stage: newStage });
    } catch (error) {
      console.error('Failed to update stage:', error);
      alert(error.message || 'Failed to update stage');
    }
  };

  const handleDelete = async (prospectId) => {
    if (!window.confirm('Are you sure you want to delete this prospect?')) return;
    try {
      await prospectService.deleteProspect(prospectId);
    } catch (error) {
      console.error('Failed to delete prospect:', error);
      alert(error.message || 'Failed to delete prospect');
    }
  };

  const getFollowUpStatus = (nextDate, stage) => {
    if (!nextDate || stage === 'Joined' || stage === 'Lost') return null;
    const d = nextDate?.toDate ? nextDate.toDate() : new Date(nextDate);
    if (Number.isNaN(d.getTime())) return null;
    const targetKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (targetKey < todayKey) return 'overdue';
    if (targetKey === todayKey) return 'today';
    return 'upcoming';
  };

  const handleQuickReschedule = async (prospect, daysToAdd) => {
    const base = prospect.nextDate
      ? prospect.nextDate.toDate
        ? prospect.nextDate.toDate()
        : new Date(prospect.nextDate)
      : new Date();
    const next = new Date(Math.max(base.getTime(), Date.now()));
    next.setDate(next.getDate() + daysToAdd);
    const isoDate = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
    try {
      await prospectService.updateProspect(prospect._id || prospect.id, { nextDate: isoDate });
    } catch (error) {
      console.error('Failed to reschedule follow-up:', error);
    }
  };

  const handleWhatsApp = (mobile, name) => {
    const cleanMobile = String(mobile || '').replace(/[^0-9]/g, '');
    const greeting = encodeURIComponent(`Hi ${name}, hope you are doing well!`);
    window.open(`https://wa.me/${cleanMobile}?text=${greeting}`, '_blank');
  };

  const currentUserId = (user?._id || user?.uid || user?.id)?.toString();
  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  const displayedProspects = prospects.filter((p) => {
    const ownerId =
      typeof p.owner === 'object' ? (p.owner?._id || p.owner?.id)?.toString() : p.owner?.toString();
    if (!isLeader) return ownerId === currentUserId;
    if (view === 'my-list') return ownerId === currentUserId;
    return true;
  });

  const dueCount = displayedProspects.filter((p) => {
    const st = getFollowUpStatus(p.nextDate, p.stage);
    return st === 'overdue' || st === 'today';
  }).length;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProspects = displayedProspects.filter((p) => {
    if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
    if (followUpFilter !== 'all') {
      const st = getFollowUpStatus(p.nextDate, p.stage);
      if (followUpFilter === 'due' && st !== 'overdue' && st !== 'today') return false;
      if (followUpFilter === 'upcoming' && st !== 'upcoming') return false;
    }
    if (normalizedQuery) {
      const hay = `${p.name || ''} ${p.mobile || ''} ${p.city || ''} ${p.source || ''} ${p.note || ''}`.toLowerCase();
      return hay.includes(normalizedQuery);
    }
    return true;
  });

  const hasFilters = followUpFilter !== 'all' || stageFilter !== 'all' || Boolean(normalizedQuery);

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {isLeader && (
            <div className="inline-flex bg-app-surface light:bg-white rounded-xl p-1 border border-app-border">
              <button
                type="button"
                onClick={() => setView('my-list')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  view === 'my-list' ? 'bg-app-primary text-white' : 'text-app-muted hover:text-app-text'
                }`}
              >
                My List
              </button>
              <button
                type="button"
                onClick={() => setView('team-list')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  view === 'team-list' ? 'bg-app-primary text-white' : 'text-app-muted hover:text-app-text'
                }`}
              >
                Team List
              </button>
            </div>
          )}
          <div className="text-xs text-app-muted">
            <span className="font-semibold text-app-text font-mono">{displayedProspects.length}</span> leads
            {dueCount > 0 && (
              <>
                <span className="mx-1.5">·</span>
                <span className="text-amber-400 light:text-amber-600 font-semibold">
                  {dueCount} follow-up{dueCount === 1 ? '' : 's'} due
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary py-2 px-4 text-sm self-start sm:self-auto"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={16} /> Add Prospect
        </button>
      </div>

      {/* Search + Follow-up + Stage Toolbar */}
      <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-3 flex flex-col gap-3 light:shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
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
              placeholder="Search name, phone, city, or source... ( Ctrl+K )"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-sm text-app-text outline-none focus:border-app-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              aria-label="Filter by stage"
              className="px-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs font-medium text-app-text outline-none focus:border-app-primary"
            >
              <option value="all">All Stages</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStageFilter('all');
                  setFollowUpFilter('all');
                }}
                className="px-2.5 py-2 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFollowUpFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
              followUpFilter === 'all'
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-bg light:bg-slate-50 text-app-muted border-app-border hover:text-app-text'
            }`}
          >
            All ({displayedProspects.length})
          </button>
          <button
            type="button"
            onClick={() => setFollowUpFilter('due')}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
              followUpFilter === 'due'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : `bg-app-bg light:bg-slate-50 border-app-border ${
                    dueCount > 0 ? 'text-amber-400 light:text-amber-600' : 'text-app-muted'
                  }`
            }`}
          >
            <Bell size={12} /> Overdue &amp; Due Today ({dueCount})
          </button>
          <button
            type="button"
            onClick={() => setFollowUpFilter('upcoming')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
              followUpFilter === 'upcoming'
                ? 'bg-sky-500 text-slate-950 border-sky-500'
                : 'bg-app-bg light:bg-slate-50 text-app-muted border-app-border hover:text-app-text'
            }`}
          >
            Upcoming
          </button>
        </div>
      </div>

      {/* Add Prospect Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 bg-black/60 z-100 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-app-surface light:bg-white p-6 rounded-2xl border border-app-border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-app-text">Add New Prospect</h3>
                <p className="text-xs text-app-muted mt-0.5">Save contact info and schedule a follow-up reminder.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-app-muted hover:bg-app-tertiary hover:text-app-text"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddProspect} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-group mb-0">
                  <label>Full Name</label>
                  <input
                    className="input-field py-2.5 text-sm"
                    placeholder="e.g. Ramesh Kulkarni"
                    value={newProspect.name}
                    onChange={(e) => setNewProspect({ ...newProspect, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group mb-0">
                  <label>Mobile Number</label>
                  <input
                    className="input-field py-2.5 text-sm"
                    placeholder="+91..."
                    value={newProspect.mobile}
                    onChange={(e) => setNewProspect({ ...newProspect, mobile: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group mb-0">
                  <label>City (Optional)</label>
                  <input
                    className="input-field py-2.5 text-sm"
                    placeholder="Nagpur"
                    value={newProspect.city}
                    onChange={(e) => setNewProspect({ ...newProspect, city: e.target.value })}
                  />
                </div>
                <div className="form-group mb-0">
                  <label>Source</label>
                  <input
                    className="input-field py-2.5 text-sm"
                    placeholder="e.g. Instagram / Relative"
                    value={newProspect.source}
                    onChange={(e) => setNewProspect({ ...newProspect, source: e.target.value })}
                  />
                </div>
                <div className="form-group mb-0">
                  <label>Initial Stage</label>
                  <select
                    className="input-field py-2.5 text-sm"
                    value={newProspect.stage}
                    onChange={(e) => setNewProspect({ ...newProspect, stage: e.target.value })}
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group mb-0">
                  <label>Next Follow-up Date</label>
                  <input
                    type="date"
                    className="input-field py-2.5 text-sm"
                    value={newProspect.nextDate}
                    onChange={(e) => setNewProspect({ ...newProspect, nextDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group mb-0">
                <label>Notes / Context</label>
                <textarea
                  className="input-field py-2.5 text-sm min-h-[72px]"
                  placeholder="Interested in wellness package, call after 6 PM..."
                  value={newProspect.note}
                  onChange={(e) => setNewProspect({ ...newProspect, note: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-app-border">
                <button
                  type="button"
                  className="btn-ghost py-2 px-4 text-sm border border-app-border"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary py-2 px-5 text-sm" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Prospect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Prospects Grid */}
      {loading ? (
        <div className="flex-center py-12 text-sm text-app-muted">Loading prospects...</div>
      ) : filteredProspects.length === 0 ? (
        <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-600 flex-center mb-3">
            <Target size={22} />
          </div>
          <p className="text-sm font-semibold text-app-text">
            {hasFilters ? 'No prospects match your current filters' : 'No prospects recorded yet'}
          </p>
          <p className="text-xs text-app-muted mt-1">
            {hasFilters ? 'Try resetting search or filters.' : 'Click "Add Prospect" to start tracking leads.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProspects.map((prospect) => {
            const prospectId = prospect._id || prospect.id;
            const ownerId =
              typeof prospect.owner === 'object'
                ? (prospect.owner?._id || prospect.owner?.id)?.toString()
                : prospect.owner?.toString();
            const isOwner = ownerId === currentUserId;
            const ownerDisplayName = prospect.owner_name || (isOwner ? 'You' : 'Member');
            const followUpStatus = getFollowUpStatus(prospect.nextDate, prospect.stage);

            return (
              <div
                key={prospectId}
                className={`bg-app-surface light:bg-white rounded-2xl p-4 md:p-5 border flex flex-col gap-3 light:shadow-sm ${
                  followUpStatus === 'overdue'
                    ? 'border-rose-500/60 light:border-rose-300'
                    : 'border-app-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-app-text truncate">{prospect.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-app-muted mt-0.5">
                      {prospect.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} /> {prospect.city}
                        </span>
                      )}
                      {prospect.source && <span>· {prospect.source}</span>}
                    </div>
                  </div>

                  <select
                    value={prospect.stage}
                    onChange={(e) => handleStageChange(prospectId, e.target.value)}
                    aria-label={`Stage for ${prospect.name}`}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border border-app-border cursor-pointer outline-none shrink-0 ${
                      STAGE_STYLES[prospect.stage] || STAGE_STYLES.New
                    }`}
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s} className="bg-app-surface text-app-text">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {prospect.note && (
                  <p className="text-xs text-app-muted italic leading-relaxed line-clamp-3">
                    &ldquo;{prospect.note}&rdquo;
                  </p>
                )}

                <div className="mt-auto flex flex-col gap-2.5 pt-1">
                  {prospect.nextDate && (
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs ${
                          followUpStatus === 'overdue'
                            ? 'text-rose-400 light:text-rose-600 font-semibold'
                            : followUpStatus === 'today'
                              ? 'text-amber-400 light:text-amber-600 font-semibold'
                              : 'text-app-muted'
                        }`}
                      >
                        <Calendar size={12} />
                        <span>{formatFirestoreDate(prospect.nextDate)}</span>
                        {followUpStatus === 'overdue' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700">
                            Overdue
                          </span>
                        )}
                        {followUpStatus === 'today' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700">
                            Due Today
                          </span>
                        )}
                      </div>

                      {prospect.stage !== 'Joined' && prospect.stage !== 'Lost' && (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickReschedule(prospect, 1)}
                            className="px-2 py-0.5 rounded-md border border-app-border text-[11px] font-semibold text-app-muted hover:text-app-text hover:bg-app-tertiary transition-colors"
                            title="Snooze follow-up by 1 day"
                          >
                            +1d
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickReschedule(prospect, 3)}
                            className="px-2 py-0.5 rounded-md border border-app-border text-[11px] font-semibold text-app-muted hover:text-app-text hover:bg-app-tertiary transition-colors"
                            title="Snooze follow-up by 3 days"
                          >
                            +3d
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {view === 'team-list' && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 light:text-blue-600">
                      <User size={12} /> Owner: {ownerDisplayName}
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-app-border flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-app-text font-mono truncate">
                      {prospect.mobile}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleWhatsApp(prospect.mobile, prospect.name)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </button>

                      {(isOwner || isLeader) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(prospectId)}
                          title="Delete Prospect"
                          aria-label={`Delete prospect ${prospect.name}`}
                          className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Prospects;
