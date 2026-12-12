import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { CriticalLogo } from './CriticalLogo';
import { useApp } from '../context/AppContext';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const { t, prefersReducedMotion } = useApp();

  useEffect(() => {
    const duration = prefersReducedMotion ? 350 : 1250;
    const timer = window.setTimeout(onFinish, duration);
    return () => window.clearTimeout(timer);
  }, [onFinish, prefersReducedMotion]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[var(--bg-canvas)] text-[var(--text-primary)] theme-transition"
      role="region"
      aria-label={t.splashAriaLabel}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0.01 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center max-w-sm"
      >
        <CriticalLogo size={88} />

        <h1 className="mt-6 font-display text-4xl sm:text-5xl font-bold tracking-tight">
          {t.brandName}
        </h1>

        <p
          className="mt-2.5 text-base sm:text-lg font-medium"
          style={{ color: 'var(--accent-ink)' }}
        >
          {t.tagline}
        </p>

        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          {t.positioning}
        </p>

        <button
          type="button"
          onClick={onFinish}
          className="mt-8 min-h-[44px] px-5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ outlineColor: 'var(--accent-ring)' }}
        >
          {t.skip}
        </button>
      </motion.div>
    </div>
  );
};
