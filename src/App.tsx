import React, { useState } from 'react';
import { Bot, Home, MessageSquare, PlaySquare, ShoppingBag, User } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CriticalLogo } from './components/CriticalLogo';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AIAssistantSheet } from './components/AIAssistantSheet';
import { HomeTab } from './components/tabs/HomeTab';
import { VideosTab } from './components/tabs/VideosTab';
import { MarketTab } from './components/tabs/MarketTab';
import { ChatTab } from './components/tabs/ChatTab';
import { ProfileTab } from './components/tabs/ProfileTab';

type TabId = 'home' | 'videos' | 'market' | 'chat' | 'profile';

const NAV_ITEMS: { id: TabId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', icon: Home },
  { id: 'videos', icon: PlaySquare },
  { id: 'market', icon: ShoppingBag },
  { id: 'chat', icon: MessageSquare },
  { id: 'profile', icon: User },
];

function SuperAppShell() {
  const { t, preferences, updatePreferences } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [forceOnboarding, setForceOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [aiOpen, setAiOpen] = useState(false);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (forceOnboarding || !preferences.onboardingComplete) {
    return (
      <OnboardingFlow
        onComplete={() => {
          setForceOnboarding(false);
          updatePreferences({ onboardingComplete: true });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] theme-transition">
      {/* Top Navigation Bar: 3-zone contract on desktop, compact 56px bar on mobile */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-left whitespace-nowrap shrink-0 focus-visible:outline-2"
            aria-label={t.brandHomeAria}
          >
            <CriticalLogo size={28} variant="lockup" />
          </button>

          <nav
            aria-label={t.navAriaPrimary}
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map(({ id }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={active ? { borderBottomColor: 'var(--accent-bg)' } : undefined}
                >
                  {t.nav[id]}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-bg)',
                color: 'var(--accent-fg)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <Bot className="w-4 h-4" />
              <span>{t.ai.buttonLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
        {activeTab === 'home' && <HomeTab onOpenAI={() => setAiOpen(true)} />}
        {activeTab === 'videos' && <VideosTab />}
        {activeTab === 'market' && <MarketTab />}
        {activeTab === 'chat' && <ChatTab />}
        {activeTab === 'profile' && (
          <ProfileTab onReplayOnboarding={() => setForceOnboarding(true)} />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label={t.navAriaMobile}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className="min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors"
                style={{ color: active ? 'var(--accent-ink)' : 'var(--text-secondary)' }}
              >
                <Icon className="w-5 h-5" />
                <span className={`text-[11px] leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                  {t.nav[id]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* AI Assistant Drawer / Modal */}
      <AIAssistantSheet open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <SuperAppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
