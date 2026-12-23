import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Users, Search, UserPlus, MessageCircle, MapPin, Phone, Mail, Trash2,
  Copy, Check, Sparkles, X, Filter
} from 'lucide-react';
import { workspaceService } from '../../services/workspaceService';

const TeamList = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const { teamMembers: members, teamLoading: loading } = useWorkspaceData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSponsorFilter, setSelectedSponsorFilter] = useState('ALL');
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'my-downline'
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [modalCopiedLink, setModalCopiedLink] = useState(false);

  const [selectedPlacementSponsorId, setSelectedPlacementSponsorId] = useState('');
  const [placementLink, setPlacementLink] = useState('');

  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    mobile: '',
    city: '',
    role: 'Member',
    sponsorId: ''
  });

  const currentUserId = (user?._id || user?.uid || user?.id)?.toString();
  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  const userInviteCode = user?.invite_code || '';
  const myPersonalInviteLink = userInviteCode
    ? `${window.location.origin}/register?code=${userInviteCode}`
    : '';

  useEffect(() => {
    if (!showAddModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal]);

  const updatePlacementLink = async (sponsorId) => {
    if (!sponsorId) return;
    const sponsorMember =
      members.find((m) => (m._id || m.id)?.toString() === sponsorId?.toString()) || user;
    if (!sponsorMember) return;

    try {
      const res = await workspaceService.getOrCreatePlacementInvite(
        workspaceId,
        'Workspace',
        sponsorMember,
        currentUserId
      );
      if (res?.code) {
        setPlacementLink(`${window.location.origin}/register?code=${res.code}`);
      }
    } catch (err) {
      console.warn('Failed to get placement invite:', err);
    }
  };

  const openAddModal = () => {
    if (currentUserId) {
      setSelectedPlacementSponsorId(currentUserId);
      setNewMember((prev) => ({ ...prev, sponsorId: currentUserId }));
      updatePlacementLink(currentUserId);
    }
    setShowAddModal(true);
  };

  const handleSponsorSelectionChange = (newSponsorId) => {
    setSelectedPlacementSponsorId(newSponsorId);
    setNewMember((prev) => ({ ...prev, sponsorId: newSponsorId }));
    updatePlacementLink(newSponsorId);
  };

  const handleCopyPersonalLink = () => {
    if (!myPersonalInviteLink) return;
    navigator.clipboard.writeText(myPersonalInviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyModalLink = () => {
    if (!placementLink) return;
    navigator.clipboard.writeText(placementLink);
    setModalCopiedLink(true);
    setTimeout(() => setModalCopiedLink(false), 2500);
  };

  const handleSharePersonalWhatsApp = () => {
    if (!myPersonalInviteLink) return;
    const msg = encodeURIComponent(
      `Hi! Join my direct selling team on GrowLine. Click here to register directly in my team:\n${myPersonalInviteLink}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const handleShareModalWhatsApp = () => {
    if (!placementLink) return;
    const sponsorMember =
      members.find((m) => (m._id || m.id)?.toString() === selectedPlacementSponsorId?.toString()) || user;
    const msg = encodeURIComponent(
      `Hi! You have been invited to join our direct selling team on GrowLine under sponsor ${sponsorMember.name}.\nRegister here: ${placementLink}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.email.trim()) return;

    const sponsorObj =
      members.find((m) => (m._id || m.id)?.toString() === newMember.sponsorId?.toString()) || user;

    try {
      setSubmitting(true);
      await workspaceService.inviteMember(
        workspaceId,
        {
          name: newMember.name,
          email: newMember.email,
          mobile: newMember.mobile,
          city: newMember.city,
          role: newMember.role,
          sponsor_id: sponsorObj?._id || sponsorObj?.id || currentUserId,
          sponsor_name: sponsorObj?.name || user?.name || 'Leader'
        },
        currentUserId,
        user?.name || 'Leader'
      );
      setShowAddModal(false);
      setNewMember({ name: '', email: '', mobile: '', city: '', role: 'Member', sponsorId: currentUserId });
    } catch (err) {
      console.error('Error inviting member:', err);
      alert(err.message || 'Failed to invite member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await workspaceService.updateMemberRole(memberId, newRole);
    } catch (err) {
      console.error('Failed to change role:', err);
      alert('Failed to update member role');
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this workspace?`)) return;
    try {
      await workspaceService.removeMemberFromWorkspace(memberId);
    } catch (err) {
      console.error('Failed to remove member:', err);
      alert('Failed to remove member');
    }
  };

  const handleWhatsApp = (mobile) => {
    if (!mobile) return;
    const cleanMobile = mobile.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanMobile}`, '_blank');
  };

  const getStatusChip = (member) => {
    if (member.isSilent) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700">
          Silent
        </span>
      );
    }
    if (member.role === 'Leader') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700">
          Leader
        </span>
      );
    }
    if (member.role === 'Co-leader') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700">
          Co-leader
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-app-bg light:bg-slate-100 text-app-muted">
        Member
      </span>
    );
  };

  const myDownlineMembers = members.filter((m) => {
    const spId = m.sponsor_id?.toString();
    return spId && spId === currentUserId;
  });

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      m.name?.toLowerCase().includes(q) ||
      m.email?.toLowerCase().includes(q) ||
      m.mobile?.toLowerCase().includes(q) ||
      m.city?.toLowerCase().includes(q) ||
      m.sponsor_name?.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (viewTab === 'my-downline') {
      return m.sponsor_id?.toString() === currentUserId;
    }

    if (selectedSponsorFilter !== 'ALL') {
      if (selectedSponsorFilter === 'DIRECT_LEADER') {
        return !m.sponsor_id || m.sponsor_id?.toString() === currentUserId;
      }
      return m.sponsor_id?.toString() === selectedSponsorFilter;
    }

    return true;
  });

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <Users size={20} className="icon-blue shrink-0" />
            Team Roster ({members.length})
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            Direct-selling team roster with sponsor &amp; downline attribution
          </p>
        </div>

        {isLeader && (
          <button
            type="button"
            className="btn-primary py-2.5 px-4 text-sm w-full sm:w-auto"
            onClick={openAddModal}
          >
            <UserPlus size={16} /> Invite / Add Member
          </button>
        )}
      </div>

      {/* Personal Invite Link Card */}
      {userInviteCode && (
        <section className="bg-app-surface light:bg-white border border-app-border border-l-4 border-l-app-primary rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 light:shadow-sm">
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2 mb-1">
              <Sparkles size={16} className="icon-blue shrink-0" />
              <strong className="text-sm md:text-base text-app-text">Your Personal Invite Link</strong>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700">
                {userInviteCode}
              </span>
            </div>
            <p className="text-xs text-app-muted">
              Anyone who signs up with your link joins directly into <strong className="text-app-text">your downline</strong>.
            </p>
          </div>

          <div className="grid grid-cols-2 md:flex items-center gap-2 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={handleCopyPersonalLink}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-app-border bg-app-bg light:bg-slate-50 text-xs font-semibold text-app-text hover:bg-app-tertiary transition-colors"
            >
              {copiedLink ? <Check size={14} className="text-emerald-400 light:text-emerald-600" /> : <Copy size={14} />}
              {copiedLink ? 'Copied!' : 'Copy Link'}
            </button>

            <button
              type="button"
              onClick={handleSharePersonalWhatsApp}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle size={14} /> WhatsApp
            </button>
          </div>
        </section>
      )}

      {/* Tabs + Side-by-Side Search & Filter Toolbar */}
      <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 light:shadow-sm">
        <div className="grid grid-cols-2 md:inline-flex bg-app-bg light:bg-slate-100 rounded-xl p-1 border border-app-border w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewTab('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewTab === 'all' ? 'bg-app-primary text-white' : 'text-app-muted hover:text-app-text'
            }`}
          >
            Full Team ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('my-downline')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewTab === 'my-downline' ? 'bg-app-primary text-white' : 'text-app-muted hover:text-app-text'
            }`}
          >
            My Downline ({myDownlineMembers.length})
          </button>
        </div>

        <div className="flex flex-row items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 min-w-0 md:flex-none md:w-[240px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member, mobile..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-sm text-app-text outline-none focus:border-app-primary"
            />
          </div>

          {isLeader && viewTab === 'all' && (
            <div className="flex items-center gap-1.5 shrink-0 max-w-[46%] md:max-w-none">
              <Filter size={15} className="hidden md:block text-app-muted shrink-0" />
              <select
                value={selectedSponsorFilter}
                onChange={(e) => setSelectedSponsorFilter(e.target.value)}
                aria-label="Filter by sponsor"
                className="px-2.5 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs font-medium text-app-text outline-none focus:border-app-primary w-full max-w-[160px] md:max-w-none md:w-auto"
              >
                <option value="ALL">All Sponsors</option>
                <option value="DIRECT_LEADER">Direct (Leader)</option>
                {members
                  .filter((m) => m.role !== 'Leader')
                  .map((m) => (
                    <option key={m._id || m.id} value={m._id || m.id}>
                      Downline of {m.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Leader Invite & Manual Add Modal */}
      {showAddModal && isLeader && (
        <div
          className="fixed inset-0 bg-black/60 z-100 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto bg-app-surface light:bg-white p-6 rounded-2xl border border-app-border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-5">
              <h3 className="text-lg font-bold text-app-text">Invite Member with Sponsor Placement</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-app-muted hover:bg-app-tertiary hover:text-app-text"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-4 bg-app-bg light:bg-slate-50 p-4 rounded-xl border border-app-border">
              <label className="flex items-center gap-1.5 text-xs font-bold text-sky-400 light:text-blue-600 mb-1">
                <Users size={14} /> Assign Sponsor / Downline Placement
              </label>
              <p className="text-xs text-app-muted mb-2.5">
                Defaults to you (Leader), or pick any member to place the new recruit in their downline:
              </p>
              <select
                className="input-field py-2.5 text-sm font-medium"
                value={selectedPlacementSponsorId}
                onChange={(e) => handleSponsorSelectionChange(e.target.value)}
              >
                <option value={currentUserId}>
                  Me ({user?.name || 'Leader'}) — Direct Sponsor
                </option>
                {members
                  .filter((m) => (m._id || m.id)?.toString() !== currentUserId)
                  .map((m) => (
                    <option key={m._id || m.id} value={m._id || m.id}>
                      Downline of: {m.name} ({m.role || 'Member'})
                    </option>
                  ))}
              </select>
            </div>

            <div className="mb-5 bg-blue-500/10 light:bg-blue-50 p-4 rounded-xl border border-blue-500/25 light:border-blue-200">
              <div className="text-xs font-bold text-app-text mb-2">
                Share Placement Link for Selected Sponsor
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  className="input-field py-2 text-xs font-mono flex-1 bg-app-bg light:bg-white"
                  value={placementLink}
                  readOnly
                />
                <button
                  type="button"
                  onClick={handleCopyModalLink}
                  className="p-2 rounded-lg border border-app-border bg-app-surface light:bg-white text-app-text hover:bg-app-tertiary"
                  title="Copy Link"
                >
                  {modalCopiedLink ? <Check size={15} className="text-emerald-400 light:text-emerald-600" /> : <Copy size={15} />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleShareModalWhatsApp}
                className="w-full mt-2.5 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle size={15} /> Send via WhatsApp
              </button>
            </div>

            <div className="border-t border-app-border pt-4">
              <h4 className="text-sm font-bold text-app-text mb-3">Or Manually Register Member</h4>
              <form onSubmit={handleAddMember} className="flex flex-col gap-3">
                <div className="form-group mb-0">
                  <label>Full Name</label>
                  <input
                    className="input-field py-2 text-sm"
                    placeholder="e.g. Sneha Patil"
                    value={newMember.name}
                    onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group mb-0">
                  <label>Email Address</label>
                  <input
                    type="email"
                    className="input-field py-2 text-sm"
                    placeholder="sneha@example.com"
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="form-group mb-0">
                    <label>Mobile Number</label>
                    <input
                      type="tel"
                      className="input-field py-2 text-sm"
                      placeholder="+91..."
                      value={newMember.mobile}
                      onChange={(e) => setNewMember({ ...newMember, mobile: e.target.value })}
                    />
                  </div>
                  <div className="form-group mb-0">
                    <label>City</label>
                    <input
                      className="input-field py-2 text-sm"
                      placeholder="Nagpur"
                      value={newMember.city}
                      onChange={(e) => setNewMember({ ...newMember, city: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group mb-0">
                  <label>Role</label>
                  <select
                    className="input-field py-2 text-sm"
                    value={newMember.role}
                    onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                  >
                    <option value="Member">Member (Downline)</option>
                    <option value="Co-leader">Co-leader</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2.5 pt-2 border-t border-app-border mt-1">
                  <button
                    type="button"
                    className="btn-ghost py-2 px-4 text-sm border border-app-border"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary py-2 px-5 text-sm" disabled={submitting}>
                    {submitting ? 'Adding...' : 'Add to Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden">
        {loading ? (
          <div className="bg-app-surface light:bg-white rounded-2xl p-8 text-center text-sm text-app-muted border border-app-border">
            Loading team members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="bg-app-surface light:bg-white rounded-2xl p-8 text-center text-sm text-app-muted border border-app-border">
            {viewTab === 'my-downline'
              ? 'No downline recruits yet. Share your personal invite link above to grow your team.'
              : searchQuery
                ? 'No members match your search.'
                : 'No members found.'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredMembers.map((member) => (
              <div
                key={member._id || member.id}
                className={`bg-app-surface light:bg-white rounded-2xl p-4 border flex flex-col gap-3 light:shadow-sm ${
                  member.isSilent ? 'border-rose-500/50 light:border-rose-300' : 'border-app-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-app-text truncate">{member.name}</div>
                    <div className="text-xs text-app-muted flex items-center gap-1 break-all mt-0.5">
                      <Mail size={11} className="shrink-0" /> {member.email}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isLeader && member.role !== 'Leader' ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member._id || member.id, e.target.value)}
                        className="px-2 py-1 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs text-app-text"
                      >
                        <option value="Member">Member</option>
                        <option value="Co-leader">Co-leader</option>
                      </select>
                    ) : (
                      getStatusChip(member)
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-app-border text-xs">
                  <div>
                    <div className="text-app-muted text-[11px]">Sponsor / Upline</div>
                    <div
                      className={`font-semibold ${
                        member.sponsor_id === currentUserId
                          ? 'text-sky-400 light:text-blue-600'
                          : 'text-app-text'
                      }`}
                    >
                      {member.role === 'Leader'
                        ? 'Workspace Owner'
                        : member.sponsor_id === currentUserId
                          ? 'You'
                          : member.sponsor_name || 'Leader'}
                    </div>
                  </div>

                  <div>
                    <div className="text-app-muted text-[11px]">Last Open</div>
                    <div
                      className={`font-semibold ${
                        member.isSilent ? 'text-rose-400 light:text-rose-600' : 'text-app-text'
                      }`}
                    >
                      {member.lastOpen}
                    </div>
                  </div>

                  {(member.city || member.mobile) && (
                    <div className="text-app-muted">
                      <div className="text-[11px]">Contact / City</div>
                      {member.city && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <MapPin size={11} /> {member.city}
                        </div>
                      )}
                      {member.mobile && (
                        <div className="flex items-center gap-1 mt-0.5 font-mono">
                          <Phone size={11} /> {member.mobile}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="text-app-muted text-[11px] mb-1">
                      Training ({member.training || 0}%)
                    </div>
                    <div className="h-1.5 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-app-primary"
                        style={{ width: `${member.training || 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-app-border">
                  {member.mobile ? (
                    <button
                      type="button"
                      onClick={() => handleWhatsApp(member.mobile)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </button>
                  ) : (
                    <span className="text-xs text-app-muted">No mobile number</span>
                  )}

                  {isLeader && member.role !== 'Leader' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member._id || member.id, member.name)}
                      className="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 light:text-rose-600 py-2 px-3 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Table (>= 768px) */}
      <div className="hidden md:block bg-app-surface light:bg-white rounded-2xl overflow-x-auto border border-app-border light:shadow-sm">
        <table className="w-full border-collapse text-left min-w-[740px]">
          <thead className="bg-app-bg light:bg-slate-50 border-b border-app-border text-xs uppercase tracking-wider text-app-muted">
            <tr>
              <th className="py-3.5 px-4 font-semibold">Member</th>
              <th className="py-3.5 px-4 font-semibold">Sponsor / Upline</th>
              <th className="py-3.5 px-4 font-semibold">City / Mobile</th>
              <th className="py-3.5 px-4 font-semibold">Role</th>
              <th className="py-3.5 px-4 font-semibold">Last Open</th>
              <th className="py-3.5 px-4 font-semibold">Training</th>
              <th className="py-3.5 px-4 font-semibold text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border text-sm">
            {loading ? (
              <tr>
                <td colSpan="7" className="py-10 text-center text-app-muted">
                  Loading team members...
                </td>
              </tr>
            ) : filteredMembers.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-10 text-center text-app-muted">
                  {viewTab === 'my-downline'
                    ? 'No downline recruits yet. Share your personal invite link above to grow your team.'
                    : searchQuery
                      ? 'No members match your search.'
                      : 'No members found.'}
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => (
                <tr key={member._id || member.id} className="hover:bg-app-bg/50 light:hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-app-text">{member.name}</div>
                    <div className="text-xs text-app-muted flex items-center gap-1 mt-0.5">
                      <Mail size={11} /> {member.email}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <span
                      className={`font-medium ${
                        member.sponsor_id === currentUserId
                          ? 'text-sky-400 light:text-blue-600'
                          : 'text-app-text'
                      }`}
                    >
                      {member.role === 'Leader'
                        ? 'Workspace Owner'
                        : member.sponsor_id === currentUserId
                          ? 'You'
                          : member.sponsor_name || 'Leader'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-app-muted">
                    {member.city && (
                      <div className="flex items-center gap-1">
                        <MapPin size={11} /> {member.city}
                      </div>
                    )}
                    {member.mobile && (
                      <div className="flex items-center gap-1 mt-0.5 font-mono">
                        <Phone size={11} /> {member.mobile}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    {isLeader && member.role !== 'Leader' ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member._id || member.id, e.target.value)}
                        className="px-2 py-1 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-xs text-app-text"
                      >
                        <option value="Member">Member</option>
                        <option value="Co-leader">Co-leader</option>
                      </select>
                    ) : (
                      getStatusChip(member)
                    )}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-xs font-semibold ${
                      member.isSilent ? 'text-rose-400 light:text-rose-600' : 'text-app-text'
                    }`}
                  >
                    {member.lastOpen}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 min-w-[100px]">
                      <div className="flex-1 h-1.5 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-app-primary"
                          style={{ width: `${member.training || 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-app-muted w-9 text-right">
                        {member.training || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-2">
                      {member.mobile ? (
                        <button
                          type="button"
                          onClick={() => handleWhatsApp(member.mobile)}
                          title="Chat on WhatsApp"
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-full text-xs font-semibold transition-colors"
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </button>
                      ) : (
                        <span className="text-xs text-app-muted">—</span>
                      )}

                      {isLeader && member.role !== 'Leader' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member._id || member.id, member.name)}
                          title="Remove from Workspace"
                          aria-label={`Remove ${member.name}`}
                          className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TeamList;
