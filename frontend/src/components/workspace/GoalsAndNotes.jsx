import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  Flag, StickyNote, Plus, Minus, Trash2, Pin, CheckCircle2, Lock
} from 'lucide-react';
import { goalService } from '../../services/goalService';
import { noteService } from '../../services/noteService';

const PERIODS = ['Daily', 'Weekly', 'Monthly'];
const NOTE_CATEGORIES = ['Meeting', 'Training', 'Planning'];

const PERIOD_STYLES = {
  Daily: {
    border: 'border-l-rose-500',
    badge: 'bg-rose-500/15 text-rose-400 light:bg-rose-50 light:text-rose-700',
    bar: 'bg-rose-500'
  },
  Weekly: {
    border: 'border-l-sky-500',
    badge: 'bg-sky-500/15 text-sky-400 light:bg-sky-50 light:text-sky-700',
    bar: 'bg-sky-500'
  },
  Monthly: {
    border: 'border-l-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700',
    bar: 'bg-emerald-500'
  }
};

const CATEGORY_STYLES = {
  Meeting: {
    top: 'border-t-sky-500',
    text: 'text-sky-400 light:text-sky-600'
  },
  Training: {
    top: 'border-t-emerald-500',
    text: 'text-emerald-400 light:text-emerald-600'
  },
  Planning: {
    top: 'border-t-amber-500',
    text: 'text-amber-400 light:text-amber-600'
  }
};

const GoalsAndNotes = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const currentUserId = user?._id || user?.uid;

  const [sectionTab, setSectionTab] = useState('goals'); // 'goals' | 'notes'
  const { goals, notes } = useWorkspaceData();
  const [periodFilter, setPeriodFilter] = useState('All');

  const [goalForm, setGoalForm] = useState({ title: '', period: 'Daily', target: 5 });
  const [savingGoal, setSavingGoal] = useState(false);

  const [noteForm, setNoteForm] = useState({ title: '', content: '', category: 'Meeting' });
  const [savingNote, setSavingNote] = useState(false);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalForm.title.trim()) return;
    try {
      setSavingGoal(true);
      await goalService.createGoal(workspaceId, currentUserId, goalForm);
      setGoalForm({ title: '', period: 'Daily', target: 5 });
    } catch (err) {
      console.error('Error creating goal:', err);
      alert('Failed to save goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleStepGoal = async (goal, delta) => {
    const next = Math.max(0, (goal.current || 0) + delta);
    try {
      await goalService.updateGoal(goal._id || goal.id, { current: next });
    } catch (err) {
      console.error('Error updating goal:', err);
    }
  };

  const handleDeleteGoal = async (goalId) => {
    try {
      await goalService.deleteGoal(goalId);
    } catch (err) {
      console.error('Error deleting goal:', err);
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!noteForm.title.trim() || !noteForm.content.trim()) return;
    try {
      setSavingNote(true);
      await noteService.createNote(workspaceId, currentUserId, noteForm);
      setNoteForm({ title: '', content: '', category: 'Meeting' });
    } catch (err) {
      console.error('Error creating note:', err);
      alert('Failed to save private note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      await noteService.updateNote(note._id || note.id, { pinned: !note.pinned });
    } catch (err) {
      console.error('Error pinning note:', err);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await noteService.deleteNote(noteId);
    } catch (err) {
      console.error('Error deleting note:', err);
    }
  };

  const filteredGoals =
    periodFilter === 'All' ? goals : goals.filter((g) => g.period === periodFilter);

  return (
    <div className="max-w-[1200px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <Flag size={20} className="text-rose-400 light:text-rose-600 shrink-0" />
            Goals &amp; Private Notes
          </h2>
          <p className="text-xs text-app-muted flex items-center gap-1.5 mt-0.5">
            <Lock size={12} /> Visible only to you · set personal targets and capture meeting notes
          </p>
        </div>

        <div className="inline-flex bg-app-surface light:bg-white rounded-xl p-1 border border-app-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSectionTab('goals')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              sectionTab === 'goals'
                ? 'bg-app-primary text-white'
                : 'text-app-muted hover:text-app-text'
            }`}
          >
            Goals ({goals.length})
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('notes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              sectionTab === 'notes'
                ? 'bg-app-primary text-white'
                : 'text-app-muted hover:text-app-text'
            }`}
          >
            Notes ({notes.length})
          </button>
        </div>
      </div>

      {/* GOALS SECTION */}
      {sectionTab === 'goals' && (
        <div className="flex flex-col gap-4">
          {/* Quick-Add Goal Bar */}
          <form
            onSubmit={handleCreateGoal}
            className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 grid grid-cols-1 md:grid-cols-[1fr_140px_120px_auto] gap-3 items-end light:shadow-sm"
          >
            <div>
              <label htmlFor="goal-title-input" className="block text-xs font-medium text-app-muted mb-1.5">
                New Personal Target
              </label>
              <input
                id="goal-title-input"
                type="text"
                className="input-field py-2.5 text-sm"
                placeholder="e.g. Call 5 prospects, Finish 2 lessons"
                value={goalForm.title}
                onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="goal-period-select" className="block text-xs font-medium text-app-muted mb-1.5">
                Period
              </label>
              <select
                id="goal-period-select"
                className="input-field py-2.5 text-sm"
                value={goalForm.period}
                onChange={(e) => setGoalForm({ ...goalForm, period: e.target.value })}
              >
                {PERIODS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="goal-target-input" className="block text-xs font-medium text-app-muted mb-1.5">
                Target
              </label>
              <input
                id="goal-target-input"
                type="number"
                min="1"
                className="input-field py-2.5 text-sm font-mono"
                value={goalForm.target}
                onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-primary py-2.5 px-4 text-sm whitespace-nowrap"
              disabled={savingGoal}
            >
              <Plus size={16} /> {savingGoal ? 'Saving...' : 'Add Goal'}
            </button>
          </form>

          {/* Period Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {['All', ...PERIODS].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodFilter(p)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  periodFilter === p
                    ? 'bg-app-primary text-white border-app-primary'
                    : 'bg-app-surface light:bg-white text-app-muted border-app-border hover:text-app-text'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Goals List */}
          {filteredGoals.length === 0 ? (
            <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center text-sm text-app-muted">
              No personal goals yet. Create a Daily, Weekly, or Monthly target above.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredGoals.map((goal) => {
                const target = goal.target || 1;
                const current = goal.current || 0;
                const pct = Math.min(100, Math.round((current / target) * 100));
                const done = current >= target;
                const style = PERIOD_STYLES[goal.period] || PERIOD_STYLES.Weekly;

                return (
                  <div
                    key={goal._id || goal.id}
                    className={`bg-app-surface light:bg-white border border-app-border border-l-4 ${
                      done ? 'border-l-emerald-500' : style.border
                    } rounded-2xl p-4 light:shadow-sm`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${style.badge}`}>
                          {goal.period}
                        </span>
                        <span className="text-sm md:text-base font-semibold text-app-text truncate">
                          {goal.title}
                        </span>
                        {done && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 light:text-emerald-600">
                            <CheckCircle2 size={14} /> Completed
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStepGoal(goal, -1)}
                          className="p-1.5 rounded-lg border border-app-border text-app-muted hover:text-app-text hover:bg-app-tertiary transition-colors"
                          aria-label="Decrease progress"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-bold text-app-text font-mono min-w-[56px] text-center">
                          {current} / {target}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepGoal(goal, 1)}
                          className="p-1.5 rounded-lg bg-app-primary hover:bg-app-primary-hover text-white transition-colors"
                          aria-label="Increase progress"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(goal._id || goal.id)}
                          title="Delete goal"
                          aria-label={`Delete goal ${goal.title}`}
                          className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors ml-1"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          done ? 'bg-emerald-500' : style.bar
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PRIVATE NOTES SECTION */}
      {sectionTab === 'notes' && (
        <div className="flex flex-col gap-4">
          <form
            onSubmit={handleCreateNote}
            className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 flex flex-col gap-3 light:shadow-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-3">
              <input
                type="text"
                className="input-field py-2.5 text-sm"
                placeholder="Note title (e.g. Monday Team Call Takeaways)"
                value={noteForm.title}
                onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                required
              />
              <select
                className="input-field py-2.5 text-sm"
                value={noteForm.category}
                onChange={(e) => setNoteForm({ ...noteForm, category: e.target.value })}
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <textarea
              className="input-field py-2.5 text-sm min-h-[96px] resize-y"
              placeholder="Write your private meeting notes, training points, or action plan..."
              value={noteForm.content}
              onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
              required
            />

            <div className="flex justify-end">
              <button type="submit" className="btn-primary py-2 px-4 text-sm" disabled={savingNote}>
                <StickyNote size={16} /> {savingNote ? 'Saving...' : 'Save Private Note'}
              </button>
            </div>
          </form>

          {notes.length === 0 ? (
            <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center text-sm text-app-muted">
              No private notes yet. Capture your meeting and training notes above.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {notes.map((note) => {
                const cat = CATEGORY_STYLES[note.category] || CATEGORY_STYLES.Meeting;
                return (
                  <div
                    key={note._id || note.id}
                    className={`bg-app-surface light:bg-white border border-app-border border-t-[3px] ${cat.top} rounded-2xl p-4 flex flex-col gap-2.5 light:shadow-sm`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className={`text-[11px] font-bold uppercase tracking-wide ${cat.text}`}>
                          {note.category}
                        </span>
                        <h4 className="text-base font-bold text-app-text mt-0.5 break-words">
                          {note.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          title={note.pinned ? 'Unpin note' : 'Pin note'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            note.pinned
                              ? 'text-amber-400 light:text-amber-500 bg-amber-500/10'
                              : 'text-app-muted hover:text-app-text hover:bg-app-tertiary'
                          }`}
                        >
                          <Pin size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note._id || note.id)}
                          title="Delete note"
                          aria-label={`Delete note ${note.title}`}
                          className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs md:text-sm text-app-muted whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GoalsAndNotes;
