import React, { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Heart, Plus, RefreshCw, Send, Smartphone, Train, Wallet, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  createPost,
  createServiceRequest,
  FeedPost,
  likePost,
  PostCategory,
  seedStarterEastAfricaData,
  ServiceRequestItem,
  ServiceType,
  subscribeToPosts,
  subscribeToServiceRequests,
} from '../../lib/firestoreData';
import { formatTzs, LIMITS } from '../../lib/validation';
import { formatNumber, formatShortDate, translateError } from '../../lib/i18n';

interface HomeTabProps {
  onOpenAI: () => void;
}

const SERVICE_OPTIONS: { id: ServiceType; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'mobile_money', icon: Wallet },
  { id: 'utility_bill', icon: Zap },
  { id: 'transit_pass', icon: Train },
  { id: 'airtime', icon: Smartphone },
];

export const HomeTab: React.FC<HomeTabProps> = ({ onOpenAI }) => {
  const { user, t, preferences, signIn } = useApp();

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PostCategory>('all');

  const [composerOpen, setComposerOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('community');
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postFeedback, setPostFeedback] = useState<string | null>(null);

  const [serviceType, setServiceType] = useState<ServiceType>('mobile_money');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('15000');
  const [reference, setReference] = useState('');
  const [serviceSubmitting, setServiceSubmitting] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [serviceHistory, setServiceHistory] = useState<ServiceRequestItem[]>([]);
  const [seeding, setSeeding] = useState(false);

  const loadPosts = () => {
    setPostsLoading(true);
    setPostsError(null);
    return subscribeToPosts(
      (items) => {
        setPosts(items);
        setPostsLoading(false);
      },
      (err) => {
        setPostsError(translateError(err, preferences.language));
        setPostsLoading(false);
      },
    );
  };

  useEffect(() => {
    const unsub = loadPosts();
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setServiceHistory([]);
      return;
    }
    const unsub = subscribeToServiceRequests(
      user.uid,
      setServiceHistory,
      (err) => console.error(err),
    );
    return () => unsub();
  }, [user]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    setPostSubmitting(true);
    setPostFeedback(null);
    try {
      await createPost({
        authorId: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'CRITICAL Member',
        category: postCategory,
        title: postTitle,
        body: postBody,
        city: preferences.city || 'Dar es Salaam',
      });
      setPostTitle('');
      setPostBody('');
      setComposerOpen(false);
    } catch (err) {
      setPostFeedback(translateError(err, preferences.language));
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    setServiceSubmitting(true);
    setServiceStatus(null);
    try {
      await createServiceRequest({
        userId: user.uid,
        serviceType,
        recipient,
        amountTzs: Number(amount) || 0,
        reference: reference || t.home.serviceTypes[serviceType],
      });
      setRecipient('');
      setReference('');
      setServiceStatus({ type: 'success', text: t.home.serviceSuccess });
    } catch (err) {
      setServiceStatus({
        type: 'error',
        text: translateError(err, preferences.language),
      });
    } finally {
      setServiceSubmitting(false);
    }
  };

  const handleSeedStarter = async () => {
    if (!user) {
      await signIn();
      return;
    }
    setSeeding(true);
    try {
      await seedStarterEastAfricaData(
        user.uid,
        user.displayName || user.email?.split('@')[0] || 'CRITICAL Creator',
      );
    } catch (err) {
      setPostsError(translateError(err, preferences.language));
    } finally {
      setSeeding(false);
    }
  };

  const filteredPosts =
    categoryFilter === 'all' ? posts : posts.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-8">
      {/* Editorial Hero Split */}
      <section className="rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide" style={{ color: 'var(--accent-ink)' }}>
              {t.brandName} · {preferences.city}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
              {t.home.heroHeadline}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              {t.home.heroSub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAI}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <Bot className="w-4 h-4" />
              <span>{t.ai.buttonLabel}</span>
            </button>

            {!user && (
              <button
                type="button"
                onClick={signIn}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)] transition-colors"
              >
                {t.auth.signIn}
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-[260px] bg-[var(--bg-surface-muted)]">
          <img
            src="/src/assets/images/hero_dar_skyline_1795694354576.jpg"
            alt={t.heroImageAlt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-5">
            <p className="text-xs font-medium text-white/90">
              {t.tagline} · {t.positioning}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid: Digital Services + Community Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Digital Services Panel */}
        <section className="lg:col-span-5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold">{t.home.digitalServicesTitle}</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.home.digitalServicesNote}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SERVICE_OPTIONS.map(({ id, icon: ServiceIcon }) => {
              const active = serviceType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setServiceType(id)}
                  className={`min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors ${
                    active
                      ? 'border-transparent'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-ink)',
                          borderColor: 'var(--accent-ring)',
                        }
                      : undefined
                  }
                >
                  <ServiceIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.home.serviceTypes[id]}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleServiceSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.home.recipientLabel}
              </label>
              <input
                type="text"
                required
                minLength={LIMITS.SERVICE_RECIPIENT_MIN}
                maxLength={LIMITS.SERVICE_RECIPIENT_MAX}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder={t.home.recipientPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2"
                style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t.home.amountLabel}
                </label>
                <input
                  type="number"
                  required
                  min={LIMITS.SERVICE_AMOUNT_MIN}
                  max={LIMITS.SERVICE_AMOUNT_MAX}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-mono-num bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2"
                  style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  {t.home.referenceLabel}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.SERVICE_REF_MAX}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder={t.home.referencePlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2"
                  style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
                />
              </div>
            </div>

            {serviceStatus && (
              <div
                role="status"
                className={`px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                  serviceStatus.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                    : 'bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/25'
                }`}
              >
                {serviceStatus.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{serviceStatus.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={serviceSubmitting}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-60"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {user ? t.home.submitService : t.auth.signIn}
            </button>
          </form>

          {/* Persisted service request activity */}
          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
              {t.home.recentRequests}
            </h3>
            {serviceHistory.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">{t.home.noRequests}</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {serviceHistory.slice(0, 4).map((item) => (
                  <li key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {t.home.serviceTypes[item.serviceType]} · {item.recipient}
                      </p>
                      <p className="text-[var(--text-secondary)] truncate">
                        {item.reference} · {t.home.serviceStatuses[item.status] ?? item.status}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold shrink-0">
                      {formatTzs(item.amountTzs, preferences.language)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Community Feed */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">{t.home.communityFeedTitle}</h2>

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
              <span>{t.home.newPostBtn}</span>
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['all', 'community', 'innovation', 'commerce', 'mobility'] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? ''
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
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
                  {t.home.categories[cat]}
                </button>
              );
            })}
          </div>

          {/* Post Composer */}
          {composerOpen && (
            <form
              onSubmit={handleCreatePost}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
            >
              <input
                type="text"
                required
                minLength={LIMITS.POST_TITLE_MIN}
                maxLength={LIMITS.POST_TITLE_MAX}
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder={t.home.postTitlePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2"
                style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
              />
              <textarea
                required
                rows={3}
                minLength={LIMITS.POST_BODY_MIN}
                maxLength={LIMITS.POST_BODY_MAX}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder={t.home.postBodyPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2"
                style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                  aria-label={t.home.postCategory}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
                >
                  <option value="community">{t.home.categories.community}</option>
                  <option value="innovation">{t.home.categories.innovation}</option>
                  <option value="commerce">{t.home.categories.commerce}</option>
                  <option value="mobility">{t.home.categories.mobility}</option>
                </select>

                <button
                  type="submit"
                  disabled={postSubmitting}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--accent-bg)',
                    color: 'var(--accent-fg)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.home.publishPost}</span>
                </button>
              </div>
              {postFeedback && (
                <p className="text-xs text-red-600 dark:text-red-400">{postFeedback}</p>
              )}
            </form>
          )}

          {/* States: Loading / Error / Empty / List */}
          {postsLoading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse"
                />
              ))}
            </div>
          ) : postsError ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 space-y-3">
              <p className="text-sm text-red-700 dark:text-red-300">{postsError}</p>
              <button
                type="button"
                onClick={loadPosts}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.states.errorRetry}</span>
              </button>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">{t.home.emptyFeed}</p>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedStarter}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--accent-bg)',
                  color: 'var(--accent-fg)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <span>{user ? t.home.loadStarterBtn : t.auth.signIn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="font-semibold" style={{ color: 'var(--accent-ink)' }}>
                      {t.home.categories[post.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{post.city}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{post.authorName}</span>
                    {post.createdAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {formatShortDate(post.createdAt, preferences.language)}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold leading-snug">
                    {post.title}
                  </h3>

                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {post.body}
                  </p>

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => (user ? likePost(post.id, post.likesCount) : signIn())}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 bg-[var(--bg-surface-muted)] hover:opacity-90 transition-opacity"
                    >
                      <Heart className="w-3.5 h-3.5" style={{ color: 'var(--accent-ink)' }} />
                      <span>{t.home.likeAction}</span>
                      <span className="font-mono-num">
                        · {formatNumber(post.likesCount, preferences.language)}
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
