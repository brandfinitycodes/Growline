import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  UserCircle, Activity, PlayCircle, Target, MessageCircle,
  AlertCircle, RefreshCw, X
} from 'lucide-react';
import { workspaceService } from '../../services/workspaceService';

const Progress = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  const fetchProgress = useCallback(async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      setError(null);
      const res = await workspaceService.getWorkspaceProgress(workspaceId);
      setData(res);
    } catch (err) {
      console.error('Failed to load progress metrics:', err);
      setError(err.message || 'Failed to load progress metrics');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  useEffect(() => {
    if (!selectedMember) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMember]);

  if (user?.role !== 'Leader' && user?.role !== 'Co-leader') {
    return (
      <div className="p-6 text-sm text-rose-400 light:text-rose-600 font-medium">
        Access Denied. Leaders and Co-leaders only.
      </div>
    );
  }

  const teamAverages = data?.teamAverages || {
    score: 0,
    silentCount: 0,
    lessonCount: 0,
    liveProspects: 0
  };
  const membersProgress = data?.membersProgress || [];

  const handleWhatsApp = (mobile, name) => {
    if (!mobile) {
      alert(`No mobile number registered for ${name}.`);
      return;
    }
    const cleanMobile = mobile.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanMobile}`, '_blank');
  };

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <UserCircle size={20} className="icon-blue shrink-0" />
            Team Progress &amp; Activity
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            Live member performance, training completion, and silent-member tracking
          </p>
        </div>

        <button
          type="button"
          onClick={fetchProgress}
          title="Refresh metrics"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-app-border bg-app-surface light:bg-white text-xs font-semibold text-app-text hover:bg-app-tertiary transition-colors self-start sm:self-auto"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex-center py-12 text-sm text-app-muted">Loading live team progress...</div>
      ) : error ? (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-sm text-rose-400 light:text-rose-700">
          {error}
        </div>
      ) : (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-sky-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
              <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
                <Activity size={14} className="text-sky-400 light:text-sky-600" /> Avg Score
              </div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-2xl md:text-3xl font-bold text-app-text">
                  {teamAverages.score}
                </span>
                <span className="text-xs text-app-muted">/ 100</span>
              </div>
            </div>

            <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-rose-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
              <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
                <AlertCircle
                  size={14}
                  className={teamAverages.silentCount > 0 ? 'text-rose-400 light:text-rose-600' : 'text-app-muted'}
                />
                Silent (14d+)
              </div>
              <div
                className={`text-2xl md:text-3xl font-bold font-mono ${
                  teamAverages.silentCount > 0 ? 'text-rose-400 light:text-rose-600' : 'text-app-text'
                }`}
              >
                {teamAverages.silentCount}
              </div>
            </div>

            <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-emerald-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
              <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
                <PlayCircle size={14} className="text-emerald-400 light:text-emerald-600" /> Lessons Done
              </div>
              <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                {teamAverages.lessonCount}
              </div>
            </div>

            <div className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-amber-500 rounded-2xl p-4 md:p-5 light:shadow-sm">
              <div className="text-xs font-medium text-app-muted flex items-center gap-1.5 mb-2">
                <Target size={14} className="text-amber-400 light:text-amber-600" /> Active Leads
              </div>
              <div className="text-2xl md:text-3xl font-bold text-app-text font-mono">
                {teamAverages.liveProspects}
              </div>
            </div>
          </div>

          {/* Ranked Member List */}
          <div className="flex flex-col gap-3">
            <h3 className="text-base font-bold text-app-text">
              Team Members ({membersProgress.length})
            </h3>

            {membersProgress.length === 0 ? (
              <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center text-sm text-app-muted">
                No team members found yet. Invite members from the Team Roster tab.
              </div>
            ) : (
              membersProgress
                .slice()
                .sort((a, b) => b.score - a.score)
                .map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className={`w-full text-left flex flex-col md:flex-row md:items-center justify-between gap-4 bg-app-surface light:bg-white rounded-2xl p-4 md:px-5 md:py-4 border transition-colors hover:border-app-primary light:shadow-sm ${
                      member.isSilent ? 'border-rose-500/50 light:border-rose-300' : 'border-app-border'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3 md:flex-[1_1_220px]">
                      <div className="min-w-0">
                        <div className="font-bold text-sm md:text-base text-app-text flex items-center gap-2 flex-wrap">
                          <span>{member.name}</span>
                          {member.isSilent && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700">
                              Silent
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-app-muted mt-0.5">Tap for details</div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold font-mono shrink-0 ${
                          member.score < 35
                            ? 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700'
                            : 'bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700'
                        }`}
                      >
                        {member.score} / 100
                      </span>
                    </div>

                    <div className="grid grid-cols-3 md:grid-cols-5 gap-3 pt-3 border-t border-app-border md:pt-0 md:border-t-0 md:flex-[2_1_420px] items-center">
                      <div className="text-left md:text-center">
                        <div className="text-[11px] text-app-muted">Training</div>
                        <div className="text-sm font-bold text-app-text font-mono">
                          {member.training}%
                        </div>
                      </div>
                      <div className="text-left md:text-center">
                        <div className="text-[11px] text-app-muted">Tasks</div>
                        <div className="text-sm font-bold text-app-text font-mono">
                          {member.tasksDone}/{member.tasksAssigned}
                        </div>
                      </div>
                      <div className="text-left md:text-center">
                        <div className="text-[11px] text-app-muted">Live Leads</div>
                        <div className="text-sm font-bold text-app-text font-mono">
                          {member.liveLeads}
                        </div>
                      </div>
                      <div className="text-left md:text-center">
                        <div className="text-[11px] text-app-muted">Streak</div>
                        <div className="text-sm font-bold text-app-text font-mono">
                          {member.streak}d
                        </div>
                      </div>
                      <div className="text-left md:text-right">
                        <div className="text-[11px] text-app-muted">Last Open</div>
                        <div
                          className={`text-sm font-bold ${
                            member.isSilent ? 'text-rose-400 light:text-rose-600' : 'text-app-text'
                          }`}
                        >
                          {member.lastOpen}
                        </div>
                      </div>
                    </div>
                  </button>
                ))
            )}
          </div>

          {/* Detail Slide-Over Drawer */}
          {selectedMember && (
            <>
              <div
                onClick={() => setSelectedMember(null)}
                className="fixed inset-0 bg-black/55 z-140"
              />
              <div
                role="dialog"
                aria-modal="true"
                className="fixed top-0 right-0 bottom-0 w-[380px] max-w-[92vw] bg-app-surface light:bg-white border-l border-app-border p-6 z-150 shadow-2xl overflow-y-auto flex flex-col"
              >
                <div className="flex items-start justify-between gap-3 mb-6">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-app-text truncate">
                      {selectedMember.name}
                    </h3>
                    <div className="text-xs text-app-muted break-all mt-0.5">
                      {selectedMember.email}
                    </div>
                    {selectedMember.mobile && (
                      <div className="text-xs text-app-muted font-mono mt-0.5">
                        {selectedMember.mobile}
                      </div>
                    )}
                    {selectedMember.isSilent && (
                      <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700">
                        Silent (Last seen {selectedMember.lastOpen})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    aria-label="Close drawer"
                    className="p-1.5 rounded-lg text-app-muted hover:text-app-text hover:bg-app-tertiary"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex flex-col gap-4 border-t border-app-border pt-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Activity Score</span>
                    <span
                      className={`text-xl font-bold font-mono ${
                        selectedMember.score < 35
                          ? 'text-rose-400 light:text-rose-600'
                          : 'text-app-text'
                      }`}
                    >
                      {selectedMember.score} / 100
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Training Completed</span>
                    <span className="font-bold text-app-text font-mono">
                      {selectedMember.training}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Tasks Progress</span>
                    <span className="font-bold text-app-text font-mono">
                      {selectedMember.tasksDone} / {selectedMember.tasksAssigned}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Active Leads</span>
                    <span className="font-bold text-app-text font-mono">
                      {selectedMember.liveLeads} prospects
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Current Streak</span>
                    <span className="font-bold text-app-text font-mono">
                      {selectedMember.streak} days
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-app-muted">Last Login</span>
                    <span
                      className={`font-bold ${
                        selectedMember.isSilent
                          ? 'text-rose-400 light:text-rose-600'
                          : 'text-app-text'
                      }`}
                    >
                      {selectedMember.lastOpen}
                    </span>
                  </div>
                </div>

                <div className="mt-auto pt-6">
                  <button
                    type="button"
                    onClick={() => handleWhatsApp(selectedMember.mobile, selectedMember.name)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors"
                  >
                    <MessageCircle size={17} /> Message via WhatsApp
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Progress;
