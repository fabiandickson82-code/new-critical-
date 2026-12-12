import React, { useEffect, useState } from 'react';
import { ArrowLeft, MessageSquare, Plus, RefreshCw, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  Community,
  CommunityMessage,
  createCommunity,
  seedStarterEastAfricaData,
  sendCommunityMessage,
  subscribeToCommunities,
  subscribeToMessages,
} from '../../lib/firestoreData';
import { LIMITS } from '../../lib/validation';
import { formatShortTime, translateError } from '../../lib/i18n';

export const ChatTab: React.FC = () => {
  const { user, t, preferences, signIn } = useApp();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');

  const loadCommunities = () => {
    setLoading(true);
    setError(null);
    return subscribeToCommunities(
      (items) => {
        setCommunities(items);
        setLoading(false);
        if (!selectedId && items.length > 0 && window.innerWidth >= 1024) {
          setSelectedId(items[0].id);
        }
      },
      (err) => {
        setError(translateError(err, preferences.language));
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    const unsub = loadCommunities();
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    const unsub = subscribeToMessages(
      selectedId,
      (items) => {
        setMessages(items);
        setMessagesLoading(false);
      },
      (err) => {
        setError(translateError(err, preferences.language));
        setMessagesLoading(false);
      },
    );
    return () => unsub();
  }, [selectedId]);

  const activeCommunity = communities.find((c) => c.id === selectedId) ?? null;

  const handleCreateCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    try {
      const id = await createCommunity({
        creatorId: user.uid,
        name,
        topic,
        city: preferences.city || 'Dar es Salaam',
      });
      setName('');
      setTopic('');
      setComposerOpen(false);
      if (id) setSelectedId(id);
    } catch (err) {
      setError(translateError(err, preferences.language));
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !messageInput.trim()) return;
    if (!user) {
      await signIn();
      return;
    }
    setSending(true);
    try {
      await sendCommunityMessage({
        communityId: selectedId,
        senderId: user.uid,
        senderName: user.displayName || user.email?.split('@')[0] || 'CRITICAL Member',
        text: messageInput,
      });
      setMessageInput('');
    } catch (err) {
      setError(translateError(err, preferences.language));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.chat.title}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.chat.subtitle}</p>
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
          <span>{t.chat.newCommunityBtn}</span>
        </button>
      </div>

      {composerOpen && (
        <form
          onSubmit={handleCreateCommunity}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            required
            minLength={LIMITS.COMMUNITY_NAME_MIN}
            maxLength={LIMITS.COMMUNITY_NAME_MAX}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.chat.communityNamePlaceholder}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
          />
          <input
            type="text"
            required
            minLength={LIMITS.COMMUNITY_TOPIC_MIN}
            maxLength={LIMITS.COMMUNITY_TOPIC_MAX}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={t.chat.communityTopicPlaceholder}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: 'var(--accent-bg)',
              color: 'var(--accent-fg)',
              border: '1px solid var(--accent-border)',
            }}
          >
            {t.chat.createChannel}
          </button>
        </form>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 flex items-center justify-between gap-3">
          <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadCommunities}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.states.errorRetry}</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[480px]">
        {/* Channels Sidebar */}
        <aside
          className={`lg:col-span-5 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden ${
            activeCommunity ? 'hidden lg:block' : 'block'
          }`}
        >
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 rounded-xl bg-[var(--bg-surface-muted)] animate-pulse" />
              ))}
            </div>
          ) : communities.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">{t.chat.emptyCommunities}</p>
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
            <ul className="divide-y divide-[var(--border-hairline)]">
              {communities.map((comm) => {
                const selected = comm.id === selectedId;
                return (
                  <li key={comm.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(comm.id)}
                      className="w-full min-h-[68px] px-5 py-4 text-left flex items-start justify-between gap-3 transition-colors hover:bg-[var(--bg-surface-muted)]"
                      style={selected ? { backgroundColor: 'var(--accent-soft)' } : undefined}
                    >
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm truncate">{comm.name}</p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-1">
                          {comm.topic}
                        </p>
                      </div>
                      <span className="text-xs text-[var(--text-secondary)] font-mono-num shrink-0">
                        {comm.city}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Active Chat Thread */}
        <section
          className={`lg:col-span-7 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col overflow-hidden min-h-[480px] ${
            activeCommunity ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeCommunity ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--text-secondary)] gap-2">
              <MessageSquare className="w-8 h-8 opacity-50" />
              <p className="text-sm">{t.chat.selectPrompt}</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label={t.chat.backToChannelsAria}
                  className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-muted)]"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold truncate">
                    {activeCommunity.name}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {activeCommunity.city} · {activeCommunity.topic}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messagesLoading ? (
                  <p className="text-xs text-[var(--text-secondary)]">{t.states.loading}</p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-[var(--text-secondary)]">{t.chat.emptyMessages}</p>
                ) : (
                  messages.map((msg) => {
                    const isMine = user?.uid === msg.senderId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[11px] text-[var(--text-secondary)] mb-1 px-1">
                          {msg.senderName}
                          {msg.createdAt
                            ? ` · ${formatShortTime(msg.createdAt, preferences.language)}`
                            : ''}
                        </span>
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? ''
                              : 'bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]'
                          }`}
                          style={
                            isMine
                              ? {
                                  backgroundColor: 'var(--accent-bg)',
                                  color: 'var(--accent-fg)',
                                  border: '1px solid var(--accent-border)',
                                }
                              : undefined
                          }
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-[var(--border-hairline)] flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={LIMITS.MESSAGE_TEXT_MAX}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={user ? t.chat.messagePlaceholder : t.states.signInPrompt}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)]"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--accent-bg)',
                    color: 'var(--accent-fg)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.chat.sendMessage}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
