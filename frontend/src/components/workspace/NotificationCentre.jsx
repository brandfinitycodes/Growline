import { useState, useEffect } from 'react';
import { Bell, CheckCheck, Target, CheckSquare, BookOpen, Megaphone, X } from 'lucide-react';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import { taskService } from '../../services/taskService';
import { formatFirestoreDate } from '../../utils/formatters';

const ICON_TONES = {
  danger: 'text-rose-400 light:text-rose-600',
  amber: 'text-amber-400 light:text-amber-600',
  emerald: 'text-emerald-400 light:text-emerald-600',
  sky: 'text-sky-400 light:text-blue-600',
  violet: 'text-violet-400 light:text-violet-600'
};

const NotificationCentre = ({ workspaceId, userId, onNavigateTab }) => {
  const [open, setOpen] = useState(false);
  const { tasks, prospects, announcements, lessons } = useWorkspaceData();

  const storageKey = `growline_read_notifs_${workspaceId}_${userId}`;
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [todayKey] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const notifications = [];

  prospects.forEach((p) => {
    if (!p.nextDate || p.stage === 'Joined' || p.stage === 'Lost') return;
    const ownerId =
      typeof p.owner === 'object' ? (p.owner?._id || p.owner?.id)?.toString() : p.owner?.toString();
    if (ownerId && ownerId !== userId) return;
    const d = p.nextDate?.toDate ? p.nextDate.toDate() : new Date(p.nextDate);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (key <= todayKey) {
      notifications.push({
        id: `followup-${p._id}-${key}`,
        icon: Target,
        tone: key < todayKey ? 'danger' : 'amber',
        title: key < todayKey ? `Overdue follow-up: ${p.name}` : `Follow-up due today: ${p.name}`,
        subtitle: `Stage: ${p.stage || 'New'}`,
        tab: 'Prospects'
      });
    }
  });

  announcements.slice(0, 5).forEach((a) => {
    notifications.push({
      id: `ann-${a._id}`,
      icon: Megaphone,
      tone: a.isUrgent ? 'danger' : 'emerald',
      title: a.isUrgent ? `Urgent: ${a.title}` : a.title || 'New Announcement',
      subtitle: 'Team announcement',
      tab: 'Announcements'
    });
  });

  tasks
    .filter((t) => t.status !== 'Done' && taskService.isTaskAssignedToUser(t, userId))
    .slice(0, 5)
    .forEach((t) => {
      notifications.push({
        id: `task-${t._id}`,
        icon: CheckSquare,
        tone: 'sky',
        title: `Pending task: ${t.title}`,
        subtitle: t.due_date ? `Due ${formatFirestoreDate(t.due_date)}` : 'Action item',
        tab: 'Tasks'
      });
    });

  lessons
    .filter((l) => !l.isCompletedForMe)
    .slice(0, 3)
    .forEach((l) => {
      notifications.push({
        id: `lesson-${l._id}`,
        icon: BookOpen,
        tone: 'violet',
        title: `Training pending: ${l.title}`,
        subtitle: `${l.folder || 'Learn'} · ${l.minutes || 5} min`,
        tab: 'Learn'
      });
    });

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const persistRead = (nextIds) => {
    setReadIds(nextIds);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch {
      // ignore storage errors
    }
  };

  const handleMarkAllRead = () => {
    persistRead(notifications.map((n) => n.id));
  };

  const handleSelectNotif = (notif) => {
    if (!readIds.includes(notif.id)) {
      persistRead([...readIds, notif.id]);
    }
    setOpen(false);
    onNavigateTab?.(notif.tab);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="theme-toggle-btn relative"
        aria-label="Open notifications"
        title="Notifications"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} className="fixed inset-0 z-90" />
          <div className="notif-popover light:bg-white">
            <div className="flex items-center justify-between px-4 py-3 border-b border-app-border">
              <strong className="text-sm text-app-text">
                Notifications ({unreadCount} unread)
              </strong>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 light:text-blue-600 hover:underline"
                  >
                    <CheckCheck size={13} /> Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-app-muted hover:text-app-text"
                  aria-label="Close notifications"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2 flex flex-col gap-1">
              {notifications.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-app-muted">
                  You&apos;re all caught up! No notifications right now.
                </div>
              ) : (
                notifications.map((n) => {
                  const Icon = n.icon;
                  const isUnread = !readIds.includes(n.id);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleSelectNotif(n)}
                      className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-xl transition-colors hover:bg-app-tertiary/70 ${
                        isUnread ? 'bg-app-bg light:bg-blue-50/70' : 'bg-transparent'
                      }`}
                    >
                      <Icon
                        size={16}
                        className={`${ICON_TONES[n.tone] || ICON_TONES.sky} shrink-0 mt-0.5`}
                      />
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-xs leading-snug text-app-text ${
                            isUnread ? 'font-semibold' : 'font-normal'
                          }`}
                        >
                          {n.title}
                        </div>
                        <div className="text-[11px] text-app-muted mt-0.5">{n.subtitle}</div>
                      </div>
                      {isUnread && (
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 light:bg-blue-600 shrink-0 mt-1.5" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationCentre;
