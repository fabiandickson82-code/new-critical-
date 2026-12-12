import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Globe,
  MessageSquare,
  PlaySquare,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CriticalLogo } from './CriticalLogo';
import { useApp } from '../context/AppContext';
import { formatNumber, LANGUAGES } from '../lib/i18n';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const SLIDE_ICONS = [Users, PlaySquare, ShoppingBag, MessageSquare, Wallet, Bot];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const { t, preferences, updatePreferences, prefersReducedMotion } = useApp();
  const [phase, setPhase] = useState<'language' | 'features'>('language');
  const [step, setStep] = useState(0);

  const slides = t.onboardingSlides;
  const current = slides[step] ?? slides[0];
  const Icon = SLIDE_ICONS[step] ?? Users;
  const isLast = step === slides.length - 1;

  const handleNext = () => {
    if (phase === 'language') {
      setPhase('features');
      setStep(0);
      return;
    }
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (phase === 'features' && step === 0) {
      setPhase('language');
      return;
    }
    if (phase === 'features' && step > 0) {
      setStep((s) => s - 1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-canvas)] text-[var(--text-primary)] theme-transition px-4 sm:px-8 py-5">
      {/* Top Bar: Logo, Quick Language Switcher, Skip */}
      <header className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
        <CriticalLogo size={32} variant="lockup" />

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t.chooseLanguage}
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
          >
            {LANGUAGES.map((lang) => {
              const active = preferences.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => updatePreferences({ language: lang.code })}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  {lang.nativeLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors"
          >
            {t.skip}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {phase === 'language' ? (
        <main className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.section
            key={`lang-screen-${preferences.language}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <p className="text-xs font-semibold tracking-wide" style={{ color: 'var(--accent-ink)' }}>
              {t.onboardingKicker} · {t.brandName}
            </p>

            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-ink)',
              }}
            >
              <Globe className="w-7 h-7" />
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-balance">
                {t.languageSelectTitle}
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
                {t.languageSelectSubtitle}
              </p>
            </div>

            {/* Dedicated Language Selection Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {LANGUAGES.map((lang) => {
                const selected = preferences.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => updatePreferences({ language: lang.code })}
                    className={`min-h-[96px] p-4 rounded-2xl border text-left flex flex-col justify-between gap-2 transition-colors ${
                      selected
                        ? 'border-transparent'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--accent-bg)',
                            color: 'var(--accent-fg)',
                            border: '1px solid var(--accent-border)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="font-display text-base font-bold">{lang.nativeLabel}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </div>
                    <div>
                      <p className="text-xs font-medium opacity-90">{lang.greeting}</p>
                      <p className="text-[11px] opacity-75 mt-0.5">{lang.regionHint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>

          <aside className="lg:col-span-5 rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="relative aspect-[16/11] w-full bg-[var(--bg-surface-muted)]">
              <img
                src="/src/assets/images/hero_dar_skyline_1795694354576.jpg"
                alt={t.heroImageAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                <p className="text-xs font-medium text-white/80">
                  Dar es Salaam · Arusha · Zanzibar
                </p>
                <p className="font-display text-xl font-bold mt-1">{t.tagline}</p>
                <p className="text-xs text-white/80 mt-1">{t.positioning}</p>
              </div>
            </div>
          </aside>
        </main>
      ) : (
        <main className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.section
            key={`${preferences.language}-${step}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5"
          >
            <p className="text-xs font-semibold tracking-wide font-mono-num" style={{ color: 'var(--accent-ink)' }}>
              {t.onboardingKicker} · {t.onboardingStepLabel} {formatNumber(step + 1, preferences.language)} /{' '}
              {formatNumber(slides.length, preferences.language)}
            </p>

            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-ink)',
              }}
            >
              <Icon className="w-7 h-7" />
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-balance">
              {current.title}
            </h1>

            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
              {current.description}
            </p>

            {/* Interactive step indicators */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {slides.map((slide, index) => {
                const isCurrent = index === step;
                return (
                  <button
                    key={slide.title}
                    type="button"
                    onClick={() => setStep(index)}
                    aria-label={`${index + 1}. ${slide.title}`}
                    className="min-h-[44px] px-2 flex items-center justify-center group"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all ${
                        isCurrent ? 'w-8' : 'w-2.5 opacity-40 group-hover:opacity-75'
                      }`}
                      style={{
                        backgroundColor: isCurrent ? 'var(--accent-bg)' : 'var(--text-secondary)',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Feature Directory Summary */}
          <aside className="lg:col-span-5 rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="relative aspect-[16/10] w-full bg-[var(--bg-surface-muted)]">
              <img
                src="/src/assets/images/hero_dar_skyline_1795694354576.jpg"
                alt={t.heroImageAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-5 text-white">
                <p className="text-xs font-medium text-white/80">
                  Dar es Salaam · Arusha · Zanzibar
                </p>
                <p className="font-display text-lg font-bold mt-0.5">{t.tagline}</p>
              </div>
            </div>

            <div className="p-5 grid grid-cols-2 gap-2.5">
              {slides.map((slide, idx) => {
                const SlideIcon = SLIDE_ICONS[idx] ?? Users;
                const active = idx === step;
                return (
                  <button
                    key={slide.title}
                    type="button"
                    onClick={() => setStep(idx)}
                    className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2.5 border transition-colors ${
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
                    <SlideIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{slide.title}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </main>
      )}

      {/* Bottom Action Footer */}
      <footer className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pt-2 pb-safe">
        <p className="text-xs text-[var(--text-secondary)] hidden sm:block">
          {t.positioning}
        </p>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {phase === 'features' && (
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[48px] px-5 py-3 rounded-xl text-sm font-medium inline-flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.back}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNext}
            className="flex-1 sm:flex-none min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-bg)',
              color: 'var(--accent-fg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            <span>{phase === 'features' && isLast ? t.getStarted : t.next}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
