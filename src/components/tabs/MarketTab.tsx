import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  createListing,
  ListingCategory,
  MarketListing,
  seedStarterEastAfricaData,
  subscribeToListings,
  updateListingStatus,
} from '../../lib/firestoreData';
import { formatTzs, LIMITS } from '../../lib/validation';
import { formatShortDate, translateError } from '../../lib/i18n';
import { uploadUserMedia } from '../../lib/mediaUpload';

const PRODUCT_IMAGES: Record<ListingCategory, string> = {
  fashion: '/src/assets/images/market_kitenge_crafts_1795694354624.jpg',
  food: '/src/assets/images/market_spices_coffee_1795694355848.jpg',
  electronics: '/src/assets/images/market_solar_hub_1795694355869.jpg',
  services: '/src/assets/images/hero_dar_skyline_1795694354576.jpg',
};

export const MarketTab: React.FC = () => {
  const { user, t, preferences, signIn } = useApp();
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ListingCategory>('all');

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceTzs, setPriceTzs] = useState('45000');
  const [category, setCategory] = useState<ListingCategory>('fashion');
  const [city, setCity] = useState(preferences.city || 'Dar es Salaam');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const loadListings = () => {
    setLoading(true);
    setError(null);
    return subscribeToListings(
      (items) => {
        setListings(items);
        setLoading(false);
      },
      (err) => {
        setError(translateError(err, preferences.language));
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    const unsub = loadListings();
    return () => unsub();
  }, []);

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    setSubmitting(true);
    setNotice(null);
    setUploadProgress(null);
    try {
      const uploadedImage = imageFile
        ? await uploadUserMedia(user.uid, imageFile, 'marketplace', setUploadProgress)
        : null;
      await createListing({
        sellerId: user.uid,
        sellerName: user.displayName || user.email?.split('@')[0] || 'CRITICAL Seller',
        title,
        description,
        priceTzs: Number(priceTzs) || 1000,
        category,
        city,
        imageUrl: uploadedImage?.downloadUrl || PRODUCT_IMAGES[category],
      });
      setTitle('');
      setDescription('');
      setImageFile(null);
      setUploadProgress(null);
      setComposerOpen(false);
    } catch (err) {
      setError(translateError(err, preferences.language));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (listing: MarketListing, nextStatus: 'reserved' | 'sold') => {
    if (!user) {
      await signIn();
      return;
    }
    try {
      await updateListingStatus(listing.id, nextStatus);
      if (nextStatus === 'reserved') {
        setNotice(t.market.reserveSuccess);
      }
    } catch (err) {
      setError(translateError(err, preferences.language));
    }
  };

  const filtered =
    categoryFilter === 'all' ? listings : listings.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.market.title}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.market.subtitle}</p>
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
          <span>{t.market.sellBtn}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'fashion', 'food', 'electronics', 'services'] as const).map((cat) => {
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
              {t.market.categories[cat]}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl px-4 py-3 text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Sell Item Form */}
      {composerOpen && (
        <form
          onSubmit={handlePublishListing}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={LIMITS.LISTING_TITLE_MIN}
              maxLength={LIMITS.LISTING_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.market.titlePlaceholder}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
            <input
              type="number"
              required
              min={LIMITS.LISTING_PRICE_MIN}
              max={LIMITS.LISTING_PRICE_MAX}
              value={priceTzs}
              onChange={(e) => setPriceTzs(e.target.value)}
              placeholder={t.market.pricePlaceholder}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-mono-num bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
          </div>

          <textarea
            required
            rows={2}
            minLength={LIMITS.LISTING_DESC_MIN}
            maxLength={LIMITS.LISTING_DESC_MAX}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.market.descPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]" htmlFor="listing-image">
              Product image (JPEG, PNG or WebP · max 5 MB)
            </label>
            <input
              id="listing-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:min-h-[40px] file:px-3 file:rounded-lg file:border file:border-[var(--border-hairline)] file:bg-[var(--bg-canvas)]"
            />
            {imageFile && (
              <p className="text-xs text-[var(--text-secondary)]">{imageFile.name}</p>
            )}
            {uploadProgress !== null && (
              <p className="text-xs text-[var(--text-secondary)]" role="status">
                Uploading image: {Math.round(uploadProgress)}%
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ListingCategory)}
              aria-label={t.home.postCategory}
              className="min-h-[44px] px-3 rounded-xl text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            >
              <option value="fashion">{t.market.categories.fashion}</option>
              <option value="food">{t.market.categories.food}</option>
              <option value="electronics">{t.market.categories.electronics}</option>
              <option value="services">{t.market.categories.services}</option>
            </select>

            <input
              type="text"
              required
              minLength={LIMITS.CITY_MIN}
              maxLength={LIMITS.CITY_MAX}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t.market.cityPlaceholder}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {t.market.publishListing}
            </button>
          </div>
        </form>
      )}

      {/* States */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 space-y-3">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadListings}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.states.errorRetry}</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">{t.market.empty}</p>
          <button
            type="button"
            onClick={async () => {
              if (!user) {
                await signIn();
                return;
              }
              try {
                await seedStarterEastAfricaData(user.uid, user.displayName || 'CRITICAL Seller');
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
          {filtered.map((item) => {
            const isSeller = user?.uid === item.sellerId;
            const statusText =
              item.status === 'sold'
                ? t.market.soldLabel
                : item.status === 'reserved'
                  ? t.market.reservedLabel
                  : t.market.availableLabel;

            return (
              <article
                key={item.id}
                className="rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[var(--bg-surface-muted)] relative overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      <span>{t.market.categories[item.category]}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.city}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className="font-semibold"
                        style={{ color: item.status === 'available' ? 'var(--accent-ink)' : undefined }}
                      >
                        {statusText}
                      </span>
                      {item.createdAt && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-num">
                            {formatShortDate(item.createdAt, preferences.language)}
                          </span>
                        </>
                      )}
                    </p>

                    <h2 className="font-display text-lg font-bold leading-snug">{item.title}</h2>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono-num text-base font-bold">
                        {formatTzs(item.priceTzs, preferences.language)}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] truncate max-w-[140px]">
                        {item.sellerName}
                      </p>
                    </div>

                    {item.status === 'available' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item, 'reserved')}
                        className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-transform active:scale-[0.98]"
                        style={{
                          backgroundColor: 'var(--accent-bg)',
                          color: 'var(--accent-fg)',
                          border: '1px solid var(--accent-border)',
                        }}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t.market.reserveBtn}</span>
                      </button>
                    )}

                    {isSeller && item.status !== 'sold' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item, 'sold')}
                        className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        {t.market.markSoldBtn}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
