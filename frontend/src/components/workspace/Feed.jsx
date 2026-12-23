import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Image, Send, Download, Trash2, Clock, Check, Upload, X, FileText } from 'lucide-react';
import { feedService } from '../../services/feedService';
import { storageService } from '../../services/storageService';
import { formatFirestoreDate } from '../../utils/formatters';

const Feed = () => {
  const { user } = useAuth();
  const { id: workspaceId } = useParams();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPostText, setNewPostText] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [downloadedIds, setDownloadedIds] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!workspaceId) return;

    const unsubscribe = feedService.subscribePosts(workspaceId, (realtimePosts) => {
      setPosts(realtimePosts);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [workspaceId]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const downloadURL = await storageService.uploadFile(file, `workspaces/${workspaceId}/feed`);
      setNewImageUrl(downloadURL);
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert('Failed to upload image. Please try pasting a direct image URL instead.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (e.target) e.target.value = '';
    }
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!newPostText.trim()) return;

    try {
      setSubmitting(true);
      await feedService.createPost(
        {
          text: newPostText.trim(),
          imageUrl: newImageUrl.trim() || undefined,
          workspace_id: workspaceId
        },
        user?._id || user?.uid,
        user?.name || 'Leader'
      );

      setNewPostText('');
      setNewImageUrl('');
      setShowImageInput(false);
    } catch (error) {
      console.error('Failed to create post:', error);
      alert(error.message || 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this flyer / post?')) return;
    try {
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      await feedService.deletePost(postId);
    } catch (error) {
      console.error('Failed to delete post:', error);
      alert('Failed to delete post');
    }
  };

  const handleDownload = async (postId, post) => {
    try {
      if (!downloadedIds.includes(postId)) {
        setDownloadedIds([...downloadedIds, postId]);
      }
      await feedService.recordDownload(postId, user?._id || user?.uid, user?.name || 'Member');

      if (post.imageUrl) {
        window.open(post.imageUrl, '_blank');
      } else {
        const blob = new Blob([post.text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GrowLine-Flyer-${postId.slice(-5)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to record download:', error);
    }
  };

  const isLeader = user?.role === 'Leader' || user?.role === 'Co-leader';

  return (
    <div className="max-w-[760px] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div>
        <h2 className="text-lg md:text-xl font-bold text-app-text flex items-center gap-2">
          <FileText size={20} className="icon-blue shrink-0" />
          Official Feed &amp; Flyers
        </h2>
        <p className="text-xs text-app-muted mt-0.5">
          Shareable meeting flyers, banners, and official team updates
        </p>
      </div>

      {/* Create Post Section (Leader / Co-leader Only) */}
      {isLeader && (
        <section className="bg-app-surface light:bg-white border border-app-border border-t-[3px] border-t-app-primary rounded-2xl p-4 md:p-5 light:shadow-sm">
          <h3 className="text-sm md:text-base font-bold text-app-text mb-3">
            Post Official Flyer or Update
          </h3>
          <form onSubmit={handlePostSubmit} className="flex flex-col gap-3">
            <textarea
              className="input-field py-2.5 text-sm min-h-[100px] resize-y"
              placeholder="Write an official message, meeting flyer details, or motivation..."
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              required
            />

            {showImageInput && (
              <div className="flex flex-col gap-3 bg-app-bg light:bg-slate-50 border border-app-border rounded-xl p-3.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    className="input-field py-2 text-sm flex-1"
                    placeholder="Paste image URL (https://...)"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                  />
                  <label
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-app-border bg-app-surface light:bg-white text-xs font-semibold text-app-text hover:bg-app-tertiary whitespace-nowrap transition-colors ${
                      uploadingImage ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <Upload size={14} /> {uploadingImage ? 'Uploading...' : 'Choose Flyer'}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      disabled={uploadingImage}
                      className="sr-only"
                    />
                  </label>
                </div>
                {newImageUrl && (
                  <div className="relative inline-block w-fit">
                    <img
                      src={newImageUrl}
                      alt="Flyer preview"
                      className="w-44 h-28 object-cover rounded-lg border border-app-border"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl('')}
                      aria-label="Remove image"
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white hover:bg-black"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowImageInput((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-app-border transition-colors ${
                  showImageInput
                    ? 'bg-blue-500/15 text-sky-400 border-app-primary light:bg-blue-50 light:text-blue-700'
                    : 'text-app-muted hover:text-app-text hover:bg-app-tertiary'
                }`}
              >
                <Image size={15} /> {showImageInput ? 'Hide Image Controls' : 'Attach Flyer / Image'}
              </button>

              <button
                type="submit"
                className="btn-primary py-2 px-4 text-sm"
                disabled={submitting || !newPostText.trim() || uploadingImage}
              >
                <Send size={15} /> {submitting ? 'Posting...' : 'Post to Feed'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Posts List */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="flex-center py-12 text-sm text-app-muted">Loading feed...</div>
        ) : posts.length === 0 ? (
          <div className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-10 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-600 flex-center mb-3">
              <FileText size={22} />
            </div>
            <p className="text-sm font-semibold text-app-text">No posts yet</p>
            <p className="text-xs text-app-muted mt-1">
              {isLeader ? 'Create the first flyer or update above.' : 'Check back later for updates.'}
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const hasDownloaded = downloadedIds.includes(post._id);
            const downloadList = post.downloaded_by || [];
            const authorDisplayName = post.author_name || post.author?.name || 'Leader';
            const authorInitial = authorDisplayName.charAt(0).toUpperCase();

            return (
              <article
                key={post._id}
                className="bg-app-surface light:bg-white border border-app-border rounded-2xl p-4 md:p-5 light:shadow-sm"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 text-sky-400 light:bg-blue-100 light:text-blue-700 flex-center text-xs font-bold shrink-0">
                      {authorInitial}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-app-text truncate">
                          {authorDisplayName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-sky-400 light:bg-blue-50 light:text-blue-700 shrink-0">
                          Official
                        </span>
                      </div>
                      <div className="text-[11px] text-app-muted flex items-center gap-1 mt-0.5">
                        <Clock size={11} /> {formatFirestoreDate(post.createdAt)}
                      </div>
                    </div>
                  </div>

                  {isLeader && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post._id)}
                      title="Delete flyer post"
                      aria-label="Delete flyer post"
                      className="p-1.5 rounded-lg text-app-muted hover:text-rose-400 hover:bg-rose-500/10 light:hover:text-rose-600 light:hover:bg-rose-50 transition-colors shrink-0"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <p className="text-sm text-app-text whitespace-pre-wrap leading-relaxed mb-3.5">
                  {post.text}
                </p>

                {post.imageUrl && (
                  <div className="mb-3.5 rounded-xl overflow-hidden border border-app-border bg-slate-950">
                    <img
                      src={post.imageUrl}
                      alt="Post attachment"
                      className="w-full max-h-[460px] object-contain block"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between flex-wrap gap-2 pt-3 border-t border-app-border">
                  <button
                    type="button"
                    onClick={() => handleDownload(post._id, post)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      hasDownloaded
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 light:text-emerald-700'
                        : 'border-app-border text-app-text hover:bg-app-tertiary'
                    }`}
                  >
                    {hasDownloaded ? <Check size={14} /> : <Download size={14} />}
                    {hasDownloaded ? 'Downloaded' : 'Download Flyer'}
                  </button>

                  <div className="flex items-center gap-2 text-xs text-app-muted">
                    <span className="font-mono">
                      {post.downloads || 0} {post.downloads === 1 ? 'download' : 'downloads'}
                    </span>
                    {isLeader && downloadList.length > 0 && (
                      <span
                        title={`Downloaded by: ${downloadList.map((d) => d.userName || d.user?.name || 'Member').join(', ')}`}
                        className="text-sky-400 light:text-blue-600 font-medium cursor-help"
                      >
                        ({downloadList.length} members)
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Feed;
