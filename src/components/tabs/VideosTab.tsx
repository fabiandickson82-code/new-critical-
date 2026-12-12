import React, { useEffect, useState } from 'react';
import { Play, Plus, RefreshCw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  createVideo,
  incrementVideoView,
  seedStarterEastAfricaData,
  subscribeToVideos,
  VideoCategory,
  VideoItem,
} from '../../lib/firestoreData';
import { LIMITS } from '../../lib/validation';
import { formatNumber, translateError } from '../../lib/i18n';
import { uploadUserMedia } from '../../lib/mediaUpload';

const THUMBNAIL_PRESETS = [
  '/src/assets/images/video_arusha_creator_1795694355616.jpg',
  '/src/assets/images/hero_dar_skyline_1795694354576.jpg',
  '/src/assets/images/market_kitenge_crafts_1795694354624.jpg',
  '/src/assets/images/market_spices_coffee_1795694355848.jpg',
];

export const VideosTab: React.FC = () => {
  const { user, t, preferences, signIn } = useApp();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | VideoCategory>('all');

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [city, setCity] = useState(preferences.city || 'Arusha');
  const [category, setCategory] = useState<VideoCategory>('creators');
  const [durationSec, setDurationSec] = useState('45');
  const [thumbnailUrl, setThumbnailUrl] = useState(THUMBNAIL_PRESETS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  const loadVideos = () => {
    setLoading(true);
    setError(null);
    return subscribeToVideos(
      (items) => {
        setVideos(items);
        setLoading(false);
      },
      (err) => {
        setError(translateError(err, preferences.language));
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    const unsub = loadVideos();
    return () => unsub();
  }, []);

  const handlePublishVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    if (!videoFile) return;
    setSubmitting(true);
    setUploadProgress(null);
    try {
      const uploadedVideo = await uploadUserMedia(user.uid, videoFile, 'videos', setUploadProgress);
      await createVideo({
        creatorId: user.uid,
        creatorName: user.displayName || user.email?.split('@')[0] || 'CRITICAL Creator',
        title,
        category,
        city,
        durationSec: Number(durationSec) || 30,
        thumbnailUrl,
        videoUrl: uploadedVideo.downloadUrl,
      });
      setTitle('');
      setVideoFile(null);
      setUploadProgress(null);
      setComposerOpen(false);
    } catch (err) {
      setError(translateError(err, preferences.language));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWatch = async (video: VideoItem) => {
    setActiveVideo(video);
    if (user) {
      try {
        await incrementVideoView(video.id, video.viewsCount);
      } catch {
        // Non-blocking view increment
      }
    }
  };

  const filtered =
    categoryFilter === 'all' ? videos : videos.filter((v) => v.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.videos.title}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.videos.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => (user ? setComposerOpen((v) => !v) : signIn())}
          className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-transform active:scale-[0.98]"
          style={{
            backgroundColor: 'var(--accent-bg)',
            color: 'var(--accent-fg)',
            border: '1px solid var(--accent-border)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>{t.videos.uploadBtn}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'creators', 'tech', 'culture', 'business'] as const).map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? ''
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
              }`}
              style={
                active
                  ? {
                      backgroundColor: 'var(--accent-bg)',
                      color: 'var(--accent-fg)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              {t.videos.categories[cat]}
            </button>
          );
        })}
      </div>

      {/* Upload Video Composer */}
      {composerOpen && (
        <form
          onSubmit={handlePublishVideo}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={LIMITS.VIDEO_TITLE_MIN}
              maxLength={LIMITS.VIDEO_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.videos.titlePlaceholder}
              className="sm:col-span-2 min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
            <input
              type="text"
              required
              minLength={LIMITS.CITY_MIN}
              maxLength={LIMITS.CITY_MAX}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t.videos.cityPlaceholder}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as VideoCategory)}
              aria-label={t.home.postCategory}
              className="min-h-[44px] px-3 rounded-xl text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            >
              <option value="creators">{t.videos.categories.creators}</option>
              <option value="tech">{t.videos.categories.tech}</option>
              <option value="culture">{t.videos.categories.culture}</option>
              <option value="business">{t.videos.categories.business}</option>
            </select>

            <input
              type="number"
              min={LIMITS.VIDEO_DURATION_MIN}
              max={LIMITS.VIDEO_DURATION_MAX}
              value={durationSec}
              onChange={(e) => setDurationSec(e.target.value)}
              aria-label={t.videos.durationLabel}
              placeholder={t.videos.durationLabel}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-mono-num bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />

            <select
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              aria-label={t.videos.coverPresetLabel}
              className="min-h-[44px] px-3 rounded-xl text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            >
              {THUMBNAIL_PRESETS.map((url, idx) => (
                <option key={url} value={url}>
                  {t.videos.coverPresetLabel} {formatNumber(idx + 1, preferences.language)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 sm:col-span-3">
            <label className="block text-xs font-medium text-[var(--text-secondary)]" htmlFor="creator-video">
              Video file (MP4 or WebM · max 100 MB)
            </label>
            <input
              id="creator-video"
              type="file"
              accept="video/mp4,video/webm"
              required
              onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:min-h-[40px] file:px-3 file:rounded-lg file:border file:border-[var(--border-hairline)] file:bg-[var(--bg-canvas)]"
            />
            {videoFile && (
              <p className="text-xs text-[var(--text-secondary)]">{videoFile.name}</p>
            )}
            {uploadProgress !== null && (
              <p className="text-xs text-[var(--text-secondary)]" role="status">
                Uploading video: {Math.round(uploadProgress)}%
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: 'var(--accent-bg)',
              color: 'var(--accent-fg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            {t.videos.publishVideo}
          </button>
        </form>
      )}

      {/* States */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="aspect-[3/4] rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 space-y-3">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadVideos}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.states.errorRetry}</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">{t.videos.empty}</p>
          <button
            type="button"
            onClick={async () => {
              if (!user) {
                await signIn();
                return;
              }
              try {
                await seedStarterEastAfricaData(user.uid, user.displayName || 'CRITICAL Creator');
              } catch (err) {
                setError(translateError(err, preferences.language));
              }
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: 'var(--accent-bg)',
              color: 'var(--accent-fg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            {user ? t.home.loadStarterBtn : t.auth.signIn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((video) => (
            <article
              key={video.id}
              className="group rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col"
            >
              <button
                type="button"
                onClick={() => handleWatch(video)}
                className="relative aspect-[4/5] w-full bg-[var(--bg-surface-muted)] text-left overflow-hidden focus-visible:outline-2"
              >
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-5 text-white">
                  <div className="flex justify-end">
                    <span
                      className="w-11 h-11 rounded-full flex items-center justify-center shadow-md"
                      style={{
                        backgroundColor: 'var(--accent-bg)',
                        color: 'var(--accent-fg)',
                      }}
                    >
                      <Play className="w-4 h-4 ml-0.5 fill-current" />
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-white/80 font-mono-num">
                      {t.videos.categories[video.category]} · {video.city} ·{' '}
                      {formatNumber(video.durationSec, preferences.language)} {t.videos.durationSuffix}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold leading-snug">
                      {video.title}
                    </h2>
                    <p className="mt-1 text-xs text-white/75 font-mono-num">
                      {video.creatorName} · {formatNumber(video.viewsCount, preferences.language)}{' '}
                      {t.videos.viewsLabel}
                    </p>
                  </div>
                </div>
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Video Story Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
        >
          <div className="max-w-md w-full rounded-3xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <div className="relative aspect-[9/12] bg-black">
              {activeVideo.videoUrl ? (
                <video
                  src={activeVideo.videoUrl}
                  poster={activeVideo.thumbnailUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  src={activeVideo.thumbnailUrl}
                  alt={activeVideo.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-90"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40 p-5 flex flex-col justify-between text-white pointer-events-none">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-num">
                    {activeVideo.city} ·{' '}
                    {formatNumber(activeVideo.durationSec, preferences.language)}{' '}
                    {t.videos.durationSuffix}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    aria-label={t.videos.closeVideoAria}
                    className="pointer-events-auto min-h-[44px] min-w-[44px] rounded-full bg-black/50 flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-bold">{activeVideo.title}</h3>
                  <p className="text-xs text-white/80">
                    {activeVideo.creatorName} ·{' '}
                    <span className="font-mono-num">
                      {formatNumber(activeVideo.viewsCount + (user ? 1 : 0), preferences.language)}{' '}
                      {t.videos.viewsLabel}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
