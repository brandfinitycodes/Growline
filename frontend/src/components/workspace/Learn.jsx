import { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceData } from '../../context/WorkspaceDataContext';
import {
  BookOpen, CheckCircle2, Circle, Plus, Folder, Trash2, Clock,
  Upload, ExternalLink, X, Eye, ChevronLeft, ChevronRight, Search
} from 'lucide-react';
import { lessonService } from '../../services/lessonService';
import { storageService } from '../../services/storageService';

const FOLDERS = ['New joiner', 'Product', 'Selling', 'Mindset', 'Compliance'];

const Learn = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();
  const { lessons, lessonsLoading: loading } = useWorkspaceData();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [folderFilter, setFolderFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewerDoc, setViewerDoc] = useState(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [useIframeMode, setUseIframeMode] = useState(false);
  const [pageLoadError, setPageLoadError] = useState(false);
  const fileInputRef = useRef(null);

  const [newLesson, setNewLesson] = useState({
    title: '',
    folder: 'New joiner',
    body: '',
    minutes: 5,
    youtubeUrl: '',
    fileName: '',
    fileUrl: ''
  });

  useEffect(() => {
    if (!viewerDoc) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setViewerDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewerDoc]);

  const currentUserId = user?._id || user?.uid || user?.id;

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingDoc(true);
      const downloadURL = await storageService.uploadFile(file, `workspaces/${workspaceId}/lessons`);
      setNewLesson((prev) => ({
        ...prev,
        fileName: file.name,
        fileUrl: downloadURL
      }));
    } catch (error) {
      console.error('Failed to upload document:', error);
      alert('Failed to upload file.');
    } finally {
      setUploadingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveDoc = () => {
    setNewLesson((prev) => ({ ...prev, fileName: '', fileUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getYoutubeEmbedUrl = (url) => {
    if (!url) return null;
    let videoId = null;
    try {
      if (url.includes('youtube.com/watch')) {
        videoId = new URLSearchParams(new URL(url).search).get('v');
      } else if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1].split('?')[0];
      } else if (url.includes('youtube.com/embed/')) {
        videoId = url.split('embed/')[1].split('?')[0];
      } else if (url.includes('youtube.com/shorts/')) {
        videoId = url.split('shorts/')[1].split('?')[0];
      }
    } catch {
      return null;
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    if (!newLesson.title.trim()) return;

    try {
      setSubmitting(true);
      await lessonService.createLesson(
        {
          ...newLesson,
          workspace_id: workspaceId
        },
        currentUserId
      );
      setShowCreateForm(false);
      setNewLesson({ title: '', folder: 'New joiner', body: '', minutes: 5, youtubeUrl: '', fileName: '', fileUrl: '' });
    } catch (err) {
      console.error('Error creating lesson:', err);
      alert(err.message || 'Failed to create lesson');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleComplete = async (id) => {
    try {
      await lessonService.toggleComplete(id, currentUserId);
    } catch (err) {
      console.error('Error updating completion:', err);
      alert(err.message || 'Failed to update lesson progress');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lesson?')) return;
    try {
      await lessonService.deleteLesson(id);
    } catch (err) {
      console.error('Error deleting lesson:', err);
      alert(err.message || 'Failed to delete lesson');
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleLessons = lessons.filter((lesson) => {
    const folder = lesson.folder || 'General';
    if (folderFilter !== 'All' && folder !== folderFilter) return false;
    if (normalizedQuery) {
      const hay = `${lesson.title || ''} ${lesson.body || ''} ${lesson.folder || ''} ${lesson.fileName || ''}`.toLowerCase();
      return hay.includes(normalizedQuery);
    }
    return true;
  });

  const groupedLessons = visibleLessons.reduce((acc, lesson) => {
    const f = lesson.folder || 'General';
    if (!acc[f]) acc[f] = [];
    acc[f].push(lesson);
    return acc;
  }, {});

  const availableFolders = [...new Set([...FOLDERS, ...lessons.map((l) => l.folder || 'General')])];
  const completedCount = lessons.filter((l) => l.isCompletedForMe).length;
  const progressPercent = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  return (
    <div className="max-w-[1100px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
            <BookOpen size={20} className="icon-blue shrink-0" />
            Learning Library
          </h2>
          <p className="text-xs text-app-muted mt-0.5">
            Training modules, YouTube lessons, and PDF resources
          </p>
        </div>

        {isLeader && (
          <button
            type="button"
            className="btn-primary py-2 px-4 text-sm self-start sm:self-auto"
            onClick={() => setShowCreateForm((v) => !v)}
          >
            {showCreateForm ? <X size={16} /> : <Plus size={16} />}
            {showCreateForm ? 'Close Form' : 'Add Lesson'}
          </button>
        )}
      </div>

      {/* Training Progress Card */}
      {lessons.length > 0 && (
        <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 light:shadow-sm">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-app-text">Your Training Progress</span>
            <span className="text-app-muted font-mono">
              {completedCount} of {lessons.length} completed ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-app-tertiary light:bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Search & Folder Filter Bar */}
      {lessons.length > 0 && (
        <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-3 flex flex-col gap-3 light:shadow-sm">
          <div className="relative max-w-md">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lessons or files..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-app-bg light:bg-slate-50 border border-app-border text-sm text-app-text outline-none focus:border-app-primary"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', ...availableFolders].map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setFolderFilter(folder)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  folderFilter === folder
                    ? 'bg-app-primary text-white border-app-primary'
                    : 'bg-app-bg light:bg-slate-50 text-app-muted border-app-border hover:text-app-text'
                }`}
              >
                {folder}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Create Lesson Form */}
      {showCreateForm && isLeader && (
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-app-primary rounded-2xl p-5 md:p-6 light:shadow-sm">
          <h3 className="text-base font-bold text-app-text mb-4">Add New Training Lesson</h3>
          <form onSubmit={handleCreateLesson} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_120px] gap-4">
              <div className="form-group mb-0">
                <label>Lesson Title</label>
                <input
                  type="text"
                  className="input-field py-2.5 text-sm"
                  placeholder="e.g. 5 Steps to Approach Cold Leads"
                  value={newLesson.title}
                  onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group mb-0">
                <label>Folder / Category</label>
                <select
                  className="input-field py-2.5 text-sm"
                  value={newLesson.folder}
                  onChange={(e) => setNewLesson({ ...newLesson, folder: e.target.value })}
                >
                  {FOLDERS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="form-group mb-0">
                <label>Minutes</label>
                <input
                  type="number"
                  className="input-field py-2.5 text-sm font-mono"
                  value={newLesson.minutes}
                  onChange={(e) => setNewLesson({ ...newLesson, minutes: Number(e.target.value) })}
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="form-group mb-0">
              <label>Lesson Notes / Key Takeaways</label>
              <textarea
                className="input-field py-2.5 text-sm min-h-[88px]"
                placeholder="Bullet points, script summary, or important action steps..."
                value={newLesson.body}
                onChange={(e) => setNewLesson({ ...newLesson, body: e.target.value })}
              />
            </div>

            <div className="form-group mb-0">
              <label>YouTube Video URL (Optional)</label>
              <input
                type="url"
                className="input-field py-2.5 text-sm"
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={newLesson.youtubeUrl}
                onChange={(e) => setNewLesson({ ...newLesson, youtubeUrl: e.target.value })}
              />
            </div>

            <div className="form-group mb-0">
              <label>Document / PDF Resource (Optional)</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  className="input-field py-2.5 text-sm flex-1"
                  placeholder="e.g. Product_Catalog_2026.pdf"
                  value={newLesson.fileName}
                  onChange={(e) => setNewLesson({ ...newLesson, fileName: e.target.value })}
                />
                <label
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-app-border bg-app-bg light:bg-slate-50 text-xs font-semibold text-app-text hover:bg-app-tertiary whitespace-nowrap transition-colors ${
                    uploadingDoc ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <Upload size={15} /> {uploadingDoc ? 'Uploading...' : 'Choose File'}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleDocUpload}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,image/*"
                    disabled={uploadingDoc}
                    className="sr-only"
                  />
                </label>
              </div>
              {newLesson.fileUrl && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 light:text-emerald-700 mt-2">
                  <span className="truncate">
                    Ready to attach: <strong>{newLesson.fileName || 'Document attached'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveDoc}
                    className="text-app-muted hover:text-app-text shrink-0"
                    title="Remove attachment"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-app-border">
              <button
                type="button"
                className="btn-ghost py-2 px-4 text-sm border border-app-border"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary py-2 px-5 text-sm"
                disabled={submitting || uploadingDoc}
              >
                {submitting ? 'Publishing...' : 'Publish Lesson'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Folders & Lessons */}
      {loading ? (
        <div className="flex-center py-12 text-sm text-app-muted">Loading learning library...</div>
      ) : Object.keys(groupedLessons).length === 0 ? (
        <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-600 flex-center mb-3">
            <BookOpen size={22} />
          </div>
          <p className="text-sm font-semibold text-app-text">
            {lessons.length === 0 ? 'No lessons published yet' : 'No lessons match your filter'}
          </p>
          <p className="text-xs text-app-muted mt-1">
            {lessons.length === 0
              ? isLeader
                ? 'Add your first training module above.'
                : 'Check back soon for onboarding material.'
              : 'Try another folder pill or clear search.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {Object.keys(groupedLessons).map((folder) => (
            <section key={folder}>
              <h3 className="flex items-center gap-2 text-base font-bold text-app-text pb-2.5 mb-3.5 border-b border-app-border">
                <Folder size={18} className="icon-blue shrink-0" />
                <span>{folder}</span>
                <span className="text-xs font-medium text-app-muted">
                  ({groupedLessons[folder].length})
                </span>
              </h3>

              <div className="flex flex-col gap-3.5">
                {groupedLessons[folder].map((lesson) => {
                  const lessonId = lesson._id || lesson.id;
                  const embedUrl = getYoutubeEmbedUrl(lesson.youtubeUrl);

                  return (
                    <article
                      key={lessonId}
                      className={`bg-app-surface light:bg-white rounded-2xl p-4 md:p-5 border transition-colors light:shadow-sm ${
                        lesson.isCompletedForMe
                          ? 'border-emerald-500/50 light:border-emerald-300'
                          : 'border-app-border'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div className="min-w-0">
                          <h4 className="text-base font-bold text-app-text leading-snug">
                            {lesson.title}
                          </h4>
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-app-bg light:bg-slate-100 text-app-muted">
                            <Clock size={11} /> {lesson.minutes} min read/watch
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleComplete(lessonId)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                              lesson.isCompletedForMe
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700'
                                : 'border-app-border text-app-muted hover:text-app-text hover:bg-app-tertiary'
                            }`}
                          >
                            {lesson.isCompletedForMe ? (
                              <CheckCircle2 size={15} />
                            ) : (
                              <Circle size={15} />
                            )}
                            {lesson.isCompletedForMe ? 'Completed' : 'Mark Complete'}
                          </button>

                          {isLeader && (
                            <button
                              type="button"
                              onClick={() => handleDelete(lessonId)}
                              title="Delete Lesson"
                              aria-label={`Delete lesson ${lesson.title}`}
                              className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      {lesson.body && (
                        <p className="text-sm text-app-text whitespace-pre-wrap leading-relaxed mb-3.5">
                          {lesson.body}
                        </p>
                      )}

                      {embedUrl && (
                        <div className="relative pb-[56.25%] h-0 overflow-hidden rounded-xl mb-3.5 border border-app-border bg-black">
                          <iframe
                            className="absolute inset-0 w-full h-full border-0"
                            src={embedUrl}
                            title={lesson.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}

                      {lesson.fileName && (
                        <div className="flex items-center flex-wrap gap-2.5 px-3.5 py-2.5 rounded-xl bg-app-bg light:bg-slate-50 border border-app-border">
                          <BookOpen size={15} className="text-app-muted shrink-0" />
                          <span className="text-xs md:text-sm font-medium text-app-text break-all">
                            {lesson.fileName}
                          </span>
                          {lesson.fileUrl && (
                            <div className="flex items-center gap-2 ml-auto shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setViewerDoc({ fileName: lesson.fileName, fileUrl: lesson.fileUrl });
                                  setPdfPage(1);
                                  setUseIframeMode(false);
                                  setPageLoadError(false);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700 text-xs font-semibold hover:bg-blue-500/25 transition-colors"
                              >
                                <Eye size={13} /> View
                              </button>
                              <a
                                href={lesson.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-app-muted hover:text-app-text"
                              >
                                Open <ExternalLink size={12} />
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* In-App PDF / Document Viewer Modal */}
      {viewerDoc && (
        <div
          onClick={() => setViewerDoc(null)}
          className="fixed inset-0 bg-black/75 z-160 flex items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[920px] h-[88vh] bg-app-surface light:bg-white rounded-2xl border border-app-border flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-app-border">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen size={17} className="icon-blue shrink-0" />
                <strong className="text-sm text-app-text truncate">{viewerDoc.fileName}</strong>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {storageService.getCloudinaryPdfPageUrl(viewerDoc.fileUrl, pdfPage) && (
                  <button
                    type="button"
                    className="btn-ghost py-1.5 px-2.5 text-xs border border-app-border"
                    onClick={() => {
                      setUseIframeMode((prev) => !prev);
                      setPageLoadError(false);
                    }}
                  >
                    {useIframeMode ? 'Page View' : 'Full PDF'}
                  </button>
                )}
                <a
                  href={viewerDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-xs font-medium border border-app-border text-app-text hover:bg-app-tertiary"
                >
                  Open <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  onClick={() => setViewerDoc(null)}
                  className="p-1.5 rounded-lg text-app-muted hover:text-app-text hover:bg-app-tertiary"
                  aria-label="Close document viewer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-app-bg light:bg-slate-100 flex flex-col items-center justify-center p-3">
              {(() => {
                const isPdf = storageService.isPdfFile(viewerDoc.fileUrl, viewerDoc.fileName);
                const cloudinaryPageUrl =
                  isPdf && !useIframeMode
                    ? storageService.getCloudinaryPdfPageUrl(viewerDoc.fileUrl, pdfPage)
                    : null;

                if (cloudinaryPageUrl) {
                  return (
                    <div className="w-full h-full flex flex-col items-center gap-3">
                      <div className="flex-1 w-full overflow-auto flex items-start justify-center">
                        {pageLoadError ? (
                          <div className="text-center p-8 text-app-muted text-sm max-w-md">
                            <p className="mb-4">
                              Page {pdfPage} could not be rendered as an image (end of document or PDF delivery not enabled in Cloudinary Security settings).
                            </p>
                            <div className="flex gap-2 justify-center flex-wrap">
                              {pdfPage > 1 && (
                                <button
                                  type="button"
                                  className="btn-ghost py-2 px-3.5 text-xs border border-app-border"
                                  onClick={() => {
                                    setPdfPage(1);
                                    setPageLoadError(false);
                                  }}
                                >
                                  Back to Page 1
                                </button>
                              )}
                              <a
                                href={viewerDoc.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-primary py-2 px-3.5 text-xs"
                              >
                                Open PDF Externally
                              </a>
                            </div>
                          </div>
                        ) : (
                          <img
                            src={cloudinaryPageUrl}
                            alt={`${viewerDoc.fileName} - Page ${pdfPage}`}
                            onError={() => setPageLoadError(true)}
                            className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-3 px-3 py-1.5 bg-app-surface light:bg-white rounded-xl border border-app-border">
                        <button
                          type="button"
                          disabled={pdfPage <= 1}
                          onClick={() => {
                            setPdfPage((p) => Math.max(1, p - 1));
                            setPageLoadError(false);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-app-text hover:bg-app-tertiary disabled:opacity-40"
                        >
                          <ChevronLeft size={15} /> Prev
                        </button>
                        <span className="text-xs font-semibold text-app-text font-mono">
                          Page {pdfPage}
                        </span>
                        <button
                          type="button"
                          disabled={pageLoadError}
                          onClick={() => {
                            setPdfPage((p) => p + 1);
                            setPageLoadError(false);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-app-text hover:bg-app-tertiary disabled:opacity-40"
                        >
                          Next <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  );
                }

                if (
                  !isPdf &&
                  (viewerDoc.fileUrl.startsWith('data:image/') ||
                    /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(viewerDoc.fileUrl))
                ) {
                  return (
                    <img
                      src={viewerDoc.fileUrl}
                      alt={viewerDoc.fileName}
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  );
                }

                return (
                  <iframe
                    src={viewerDoc.fileUrl}
                    title={viewerDoc.fileName}
                    className="w-full h-full border-0 rounded-lg bg-white"
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Learn;
