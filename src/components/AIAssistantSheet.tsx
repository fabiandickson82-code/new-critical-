import React, { useEffect, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppErrorCode, LanguageCode, LANGUAGES } from '../lib/i18n';

interface AIAssistantSheetProps {
  open: boolean;
  onClose: () => void;
}

interface MessageTurn {
  role: 'user' | 'model';
  text: string;
  failed?: boolean;
}

export const AIAssistantSheet: React.FC<AIAssistantSheetProps> = ({ open, onClose }) => {
  const { user, signIn, t, preferences } = useApp();
  const [messages, setMessages] = useState<MessageTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyLanguage, setReplyLanguage] = useState<LanguageCode>(preferences.language);
  const [hasCustomReplyLang, setHasCustomReplyLang] = useState(false);

  // Default AI reply language to user's selected app language unless overridden in-chat
  useEffect(() => {
    if (!hasCustomReplyLang) {
      setReplyLanguage(preferences.language);
    }
  }, [preferences.language, hasCustomReplyLang]);

  if (!open) return null;

  const postChatRequest = async (
    trimmed: string,
    cleanHistory: { role: 'user' | 'model'; text: string }[],
    forceRefreshToken: boolean,
  ) => {
    if (!user) {
      throw new Error(t.ai.signInRequired);
    }
    const idToken = await user.getIdToken(forceRefreshToken);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35_000);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          language: preferences.language,
          responseLanguage: replyLanguage,
          contextCity: preferences.city,
          history: cleanHistory,
        }),
        signal: controller.signal,
      });

      let data: { reply?: string; errorCode?: AppErrorCode } = {};
      try {
        data = (await response.json()) as { reply?: string; errorCode?: AppErrorCode };
      } catch {
        // Non-JSON response falls through to errorCode / fallback mapping
      }

      return { response, data };
    } finally {
      window.clearTimeout(timer);
    }
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (loading) return;

    if (!trimmed || trimmed.length > 2000) {
      setError(t.errors.AI_INVALID_MESSAGE);
      return;
    }

    if (!user) {
      setError(t.ai.signInRequired);
      return;
    }

    setError(null);
    // Only include completed user/model turns in history sent to Gemini
    const completedHistory = messages
      .filter((turn) => !turn.failed)
      .map(({ role, text }) => ({ role, text }))
      .slice(-10);

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      let { response, data } = await postChatRequest(trimmed, completedHistory, false);

      // Refresh expired Firebase ID token once automatically before failing
      if (response.status === 401 && data.errorCode === 'AUTH_INVALID_TOKEN') {
        ({ response, data } = await postChatRequest(trimmed, completedHistory, true));
      }

      if (!response.ok || !data.reply) {
        const localized = data.errorCode && t.errors[data.errorCode];
        throw new Error(localized || t.ai.errorFallback);
      }

      setMessages((prev) => [...prev, { role: 'model', text: data.reply! }]);
    } catch (err) {
      // Mark the last pending user message as failed so it never corrupts future Gemini history
      setMessages((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const lastIdx = copy.length - 1;
        if (copy[lastIdx].role === 'user') {
          copy[lastIdx] = { ...copy[lastIdx], failed: true };
        }
        return copy;
      });

      if (
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        (err instanceof DOMException && err.name === 'AbortError') ||
        err instanceof TypeError
      ) {
        setError(t.errors.AI_NETWORK_ERROR);
      } else {
        const known = err instanceof Error && err.message ? err.message : t.ai.errorFallback;
        setError(known);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.ai.title}
    >
      <div className="w-full sm:max-w-xl h-[85vh] sm:h-[660px] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] overflow-hidden">
        {/* Drag handle on mobile */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="w-10 h-1.5 rounded-full bg-[var(--border-hairline)]" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-bg)',
                  color: 'var(--accent-fg)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold truncate">{t.ai.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] truncate">{t.ai.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.ai.closeAria}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Per-conversation AI response language selector */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-secondary)]">{t.ai.replyLanguageLabel}</span>
            <div
              role="group"
              aria-label={t.ai.replyLanguageLabel}
              className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
            >
              {LANGUAGES.map((lang) => {
                const active = replyLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setReplyLanguage(lang.code);
                      setHasCustomReplyLang(true);
                    }}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? ''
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
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!user ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-4">
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.ai.signInRequired}
              </p>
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
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.onboardingSlides[5].description}
              </p>
              <div className="space-y-2">
                {t.ai.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="w-full min-h-[44px] text-left px-4 py-3 rounded-xl text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-muted)] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((turn, idx) => (
              <div
                key={idx}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    turn.role === 'user'
                      ? turn.failed
                        ? 'opacity-65'
                        : ''
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  }`}
                  style={
                    turn.role === 'user'
                      ? {
                          backgroundColor: 'var(--accent-bg)',
                          color: 'var(--accent-fg)',
                          border: '1px solid var(--accent-border)',
                        }
                      : undefined
                  }
                >
                  {turn.text}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start" role="status" aria-live="polite">
              <div className="rounded-2xl px-4 py-3 text-xs font-medium bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                {t.ai.thinking}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl px-4 py-3 text-xs font-medium bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/25"
            >
              {error}
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-2 pb-safe"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder={user ? t.ai.placeholder : t.ai.signInRequired}
            disabled={!user || loading}
            maxLength={2000}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 disabled:opacity-60"
            style={{ ['--tw-ring-color' as string]: 'var(--accent-ring)' }}
          />
          <button
            type="submit"
            disabled={!user || loading || !input.trim()}
            aria-label={t.ai.send}
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-bg)',
              color: 'var(--accent-fg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.ai.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
