import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import { Megaphone, Send, Trash2, Clock } from 'lucide-react';
import { announcementService } from '../../services/announcementService';
import { formatFirestoreDate } from '../../utils/formatters';

const Announcements = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const { announcements, announcementsLoading: loading } = useWorkspaceData();
  const [submitting, setSubmitting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;

    try {
      setSubmitting(true);
      await announcementService.createAnnouncement(
        {
          title: newTitle.trim(),
          body: newBody.trim(),
          workspace_id: workspaceId
        },
        user?._id || user?.uid,
        user?.name || 'Leader'
      );
      setNewTitle('');
      setNewBody('');
    } catch (err) {
      console.error('Error posting announcement:', err);
      alert(err.message || 'Failed to post announcement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    try {
      await announcementService.deleteAnnouncement(id);
    } catch (err) {
      console.error('Error deleting announcement:', err);
      alert(err.message || 'Failed to delete announcement');
    }
  };

  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  return (
    <div className="max-w-[900px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <Megaphone size={20} className="icon-blue shrink-0" />
            Official Announcements
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            {announcements.length} broadcast{announcements.length === 1 ? '' : 's'} from leadership
          </p>
        </div>
      </div>

      {/* Create Announcement (Leader Only) */}
      {isLeader && (
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-app-primary rounded-2xl p-4 md:p-5 light:shadow-sm">
          <h3 className="text-sm md:text-base font-bold text-app-text mb-3.5">
            Post Team Announcement
          </h3>
          <form onSubmit={handlePostSubmit} className="flex flex-col gap-3">
            <input
              className="input-field py-2.5 text-sm font-semibold"
              placeholder="Announcement title (e.g. Saturday Team Call @ 8 PM)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <textarea
              className="input-field py-2.5 text-sm min-h-[96px] resize-y"
              placeholder="Write your note, meeting link, or guidance to the team..."
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              required
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-primary py-2 px-4 text-sm"
                disabled={submitting || !newTitle.trim() || !newBody.trim()}
              >
                <Send size={15} /> {submitting ? 'Posting...' : 'Send to Team'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Announcements List */}
      <div className="flex flex-col gap-3.5">
        {loading ? (
          <div className="flex-center py-10 text-sm text-app-muted">Loading announcements...</div>
        ) : announcements.length === 0 ? (
          <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-600 flex-center mb-3">
              <Megaphone size={22} />
            </div>
            <p className="text-sm font-semibold text-app-text">No announcements yet</p>
            <p className="text-xs text-app-muted mt-1">
              {isLeader ? 'Post the first broadcast note above.' : 'Stay tuned for updates from your leader.'}
            </p>
          </div>
        ) : (
          announcements.map((ann) => {
            const annId = ann._id || ann.id;
            const authorDisplayName = ann.author_name || ann.author?.name || 'Leader';

            return (
              <article
                key={annId}
                className="bg-app-surface light:bg-white border border-app-border border-l-4 border-l-app-primary rounded-2xl p-4 md:p-5 light:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h4 className="text-base font-bold text-app-text leading-snug">{ann.title}</h4>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-app-muted bg-app-bg light:bg-slate-100 px-2.5 py-1 rounded-full">
                      <Clock size={11} /> {formatFirestoreDate(ann.createdAt)}
                    </span>
                    {isLeader && (
                      <button
                        type="button"
                        onClick={() => handleDelete(annId)}
                        title="Delete Announcement"
                        aria-label={`Delete announcement ${ann.title}`}
                        className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-app-text whitespace-pre-wrap leading-relaxed mb-3">
                  {ann.body}
                </p>
                <div className="pt-2.5 border-t border-app-border text-xs text-app-muted">
                  Posted by <strong className="text-app-text">{authorDisplayName}</strong>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Announcements;
