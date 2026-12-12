import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, LogOut, Moon, RotateCcw, Sun, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACCENT_THEMES, THEME_MAP } from '../../lib/themes';
import { LANGUAGES, translateError } from '../../lib/i18n';
import { LIMITS } from '../../lib/validation';

interface ProfileTabProps {
  onReplayOnboarding: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ onReplayOnboarding }) => {
  const {
    user,
    t,
    preferences,
    activeAccent,
    prefersReducedMotion,
    updatePreferences,
    signIn,
    signOut,
    authError,
  } = useApp();

  const [city, setCity] = useState(preferences.city);
  const [bio, setBio] = useState(preferences.bio);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setCity(preferences.city);
    setBio(preferences.bio);
  }, [preferences.city, preferences.bio]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCity = city.trim();
    const trimmedBio = bio.trim();

    if (trimmedCity.length < LIMITS.CITY_MIN) {
      setSavedNotice(false);
      setSaveError(t.errors.VALIDATION_POST_LENGTH);
      return;
    }

    setSaving(true);
    setSavedNotice(false);
    setSaveError(null);
    try {
      await updatePreferences({ city: trimmedCity, bio: trimmedBio });
      setSavedNotice(true);
    } catch (err) {
      const translated = translateError(err, preferences.language);
      setSaveError(
        translated === t.errors.GENERIC_ERROR ? t.errors.PROFILE_SAVE_FAILED : translated,
      );
    } finally {
      setSaving(false);
    }
  };

  const activeThemeConfig = THEME_MAP[activeAccent];

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.profile.title}</h1>
      </div>

      {/* Account Card */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || t.common.userAvatarAlt}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl object-cover border border-[var(--border-hairline)]"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-ink)',
                }}
              >
                <UserCheck className="w-5 h-5" />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                {user ? user.displayName || user.email : t.auth.guestLabel}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {user ? `${t.auth.signedInAs} ${user.email}` : t.auth.syncNotice}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.auth.signOut}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {t.auth.signIn}
            </button>
          )}
        </div>

        {authError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {authError}
          </p>
        )}

        <form
          onSubmit={handleSaveProfile}
          className="pt-4 border-t border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              {t.profile.cityLabel}
            </label>
            <input
              type="text"
              required
              minLength={LIMITS.CITY_MIN}
              maxLength={LIMITS.CITY_MAX}
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setSavedNotice(false);
                setSaveError(null);
              }}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              {t.profile.bioLabel}
            </label>
            <input
              type="text"
              maxLength={LIMITS.BIO_MAX}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setSavedNotice(false);
                setSaveError(null);
              }}
              placeholder={t.profile.bioPlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            {saveError ? (
              <span
                role="alert"
                className="text-xs font-medium text-red-600 dark:text-red-400"
              >
                {saveError}
              </span>
            ) : savedNotice ? (
              <span
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {t.profile.profileSaved}
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-semibold disabled:opacity-60 transition-opacity"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {saving ? t.profile.savingProfile : t.profile.saveProfile}
            </button>
          </div>
        </form>
      </section>

      {/* Theme & Appearance Settings */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">{t.profile.preferencesSection}</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.profile.activeThemeLabel}:{' '}
              <span className="font-semibold" style={{ color: 'var(--accent-ink)' }}>
                {activeThemeConfig.name[preferences.language]} ({activeThemeConfig.hex})
              </span>
            </p>
          </div>

          {/* Light / Dark Mode Switch */}
          <div
            role="group"
            aria-label={t.profile.modeLabel}
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              onClick={() => updatePreferences({ themeMode: 'light' })}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                preferences.themeMode === 'light'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={
                preferences.themeMode === 'light'
                  ? {
                      backgroundColor: 'var(--accent-bg)',
                      color: 'var(--accent-fg)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t.profile.lightMode}</span>
            </button>

            <button
              type="button"
              onClick={() => updatePreferences({ themeMode: 'dark' })}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                preferences.themeMode === 'dark'
                  ? ''
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={
                preferences.themeMode === 'dark'
                  ? {
                      backgroundColor: 'var(--accent-bg)',
                      color: 'var(--accent-fg)',
                      border: '1px solid var(--accent-border)',
                    }
                  : undefined
              }
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{t.profile.darkMode}</span>
            </button>
          </div>
        </div>

        {/* Automatic Color Rotation Toggle */}
        <div className="flex items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
          <div className="space-y-1">
            <p className="text-sm font-semibold">{t.profile.autoRotateLabel}</p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.profile.autoRotateHint}
              {prefersReducedMotion ? ` (${t.common.reducedMotionActive})` : ''}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={preferences.autoRotateTheme}
            onClick={() => updatePreferences({ autoRotateTheme: !preferences.autoRotateTheme })}
            className="min-h-[44px] min-w-[72px] px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors"
            style={
              preferences.autoRotateTheme
                ? {
                    backgroundColor: 'var(--accent-bg)',
                    color: 'var(--accent-fg)',
                    border: '1px solid var(--accent-border)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface-muted)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }
            }
          >
            {preferences.autoRotateTheme ? t.common.on : t.common.off}
          </button>
        </div>

        {/* 6 Brand Color Themes */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.profile.fixedThemeLabel}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ACCENT_THEMES.map((theme) => {
              const isSelected = preferences.accentTheme === theme.id;
              const isCurrentlyActive = activeAccent === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() =>
                    updatePreferences({
                      accentTheme: theme.id,
                      autoRotateTheme: false,
                    })
                  }
                  className={`min-h-[56px] p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected || isCurrentlyActive
                      ? 'border-[var(--text-primary)] bg-[var(--bg-canvas)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl shrink-0 border border-black/15 dark:border-white/15 flex items-center justify-center"
                      style={{ backgroundColor: theme.hex, color: theme.onAccent }}
                    >
                      {isCurrentlyActive && <Check className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {theme.name[preferences.language]}
                      </p>
                      <p className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                        {theme.hex}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Language & Onboarding Replay */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-md">
            <h2 className="font-display text-lg font-bold">{t.profile.languageSection}</h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.profile.languageHint}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {LANGUAGES.map((lang) => {
              const active = preferences.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => updatePreferences({ language: lang.code })}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'border-transparent'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-bg)',
                          color: 'var(--accent-fg)',
                          borderColor: 'var(--accent-border)',
                        }
                      : undefined
                  }
                >
                  {lang.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.profile.replayOnboarding}</span>
          </button>
        </div>
      </section>

      {/* Backend & Integration Status Disclosure */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
        <h2 className="font-display text-base font-bold">{t.profile.integrationStatusTitle}</h2>
        <ul className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
          {t.profile.integrationItems.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
};
