import React from 'react';
import { getDictionary } from '../lib/i18n';

interface State {
  hasError: boolean;
  errorMessage: string;
}

function getSavedLanguage(): string | null {
  try {
    const raw = localStorage.getItem('critical_user_preferences_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { language?: string };
    return parsed.language ?? null;
  } catch {
    return null;
  }
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || '',
    };
  }

  render() {
    if (this.state.hasError) {
      const dict = getDictionary(getSavedLanguage());
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">{dict.states.errorBoundaryTitle}</h2>
            <p className="text-sm text-[var(--text-secondary)] break-words">
              {this.state.errorMessage || dict.states.unexpectedError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              {dict.states.errorBoundaryReload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
