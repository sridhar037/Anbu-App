import React from 'react';
import {
  BookOpen,
  Bot,
  Compass,
  Heart,
  HelpCircle,
  MessageCircle,
  Moon,
  Shield,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import type { ScreenId } from '../types/anbu.ts';
import { OfflineIndicator } from './PWAInstallButton.tsx';
import { AnbuLogo } from './AnbuLogo.tsx';

const DESKTOP_TABS: Array<{
  id: ScreenId;
  dictKey:
    | 'nav_discover'
    | 'nav_connections'
    | 'nav_messages'
    | 'nav_moments'
    | 'nav_ai_chat'
    | 'nav_blog'
    | 'nav_profile';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'discover', dictKey: 'nav_discover', icon: Compass },
  { id: 'connections', dictKey: 'nav_connections', icon: Heart },
  { id: 'messages', dictKey: 'nav_messages', icon: MessageCircle },
  { id: 'ai_chat', dictKey: 'nav_ai_chat', icon: Bot },
  { id: 'blog', dictKey: 'nav_blog', icon: BookOpen },
  { id: 'moments', dictKey: 'nav_moments', icon: Sparkles },
  { id: 'profile_settings', dictKey: 'nav_profile', icon: User },
];

const MOBILE_TABS: Array<{
  id: ScreenId;
  dictKey: 'nav_discover' | 'nav_messages' | 'nav_ai_chat' | 'nav_blog' | 'nav_profile';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'discover', dictKey: 'nav_discover', icon: Compass },
  { id: 'messages', dictKey: 'nav_messages', icon: MessageCircle },
  { id: 'ai_chat', dictKey: 'nav_ai_chat', icon: Bot },
  { id: 'blog', dictKey: 'nav_blog', icon: BookOpen },
  { id: 'profile_settings', dictKey: 'nav_profile', icon: User },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { screen, setScreen, me, darkMode, toggleDarkMode, tr } = useAnbu();
  const isAdmin = me?.user?.role === 'admin';

  const isTabActive = (tabId: ScreenId) => {
    if (screen === tabId) return true;
    if (tabId === 'discover' && screen === 'compatibility_detail') {
      return true;
    }
    if (tabId === 'connections' && screen === 'likes_received') return true;
    if (
      tabId === 'profile_settings' &&
      [
        'profile_create',
        'photo_upload',
        'preferences',
        'search_preferences',
        'personality_quiz',
        'premium_pricing',
        'checkout',
        'payment_result',
        'privacy_safety',
        'verification',
        'report_block',
        'help_support',
        'admin',
      ].includes(screen)
    ) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-[#FFF9F7] text-[#23102B] dark:bg-[#14091B] dark:text-[#F8EFFB]">
      {/* Top Bar (No scattered language selector — language is set at Registration & Settings only) */}
      <header className="sticky top-0 z-30 h-14 border-b border-[#381B45]/10 bg-[#FFF9F7]/90 backdrop-blur-md dark:border-white/10 dark:bg-[#14091B]/90">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          {/* Zone 1: Brand Lockup */}
          <button
            type="button"
            onClick={() => setScreen('discover')}
            aria-label="ANBU Home"
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AnbuLogo variant="header" />
          </button>

          {/* Zone 2: Clean Desktop Navigation */}
          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
            {DESKTOP_TABS.map((tab) => {
              const active = isTabActive(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScreen(tab.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#381B45] dark:text-[#E9B96E]'
                      : 'text-[#6B5478] hover:text-[#381B45] dark:text-[#B59EC2] dark:hover:text-white'
                  }`}
                >
                  {tr(tab.dictKey)}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-3.5 h-0.5 rounded-full bg-[#FF647C]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Customer Support / Help + Theme Toggle + Contextual CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScreen('help_support')}
              aria-label="Help & Customer Support"
              title="Help & Customer Support"
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                screen === 'help_support'
                  ? 'bg-[#381B45] text-[#FFF9F7] dark:bg-[#FF647C]'
                  : 'text-[#4A3654] hover:bg-[#381B45]/8 dark:text-[#E9B96E] dark:hover:bg-white/10'
              }`}
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Help</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-[#4A3654] hover:bg-[#381B45]/8 dark:text-[#E9B96E] dark:hover:bg-white/10 cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAdmin && screen !== 'admin' ? (
              <button
                type="button"
                onClick={() => setScreen('admin')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#381B45] px-3 text-xs font-medium text-[#FFF9F7] hover:bg-[#4F2960] dark:bg-[#E9B96E] dark:text-[#14091B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tr('nav_admin')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setScreen('premium_pricing')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#FF647C] px-3 text-xs font-medium text-white hover:bg-[#E84F68] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{me?.subscription?.tier === 'free' ? tr('nav_upgrade') : `ANBU ${me?.subscription?.tier?.toUpperCase()}`}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Quick Secondary Strip for Connections, Moments & Support */}
      <div className="flex items-center justify-center gap-2 border-b border-[#381B45]/8 bg-[#FFF9F7]/70 px-3 py-1.5 dark:border-white/8 dark:bg-[#14091B]/70 lg:hidden">
        <button
          type="button"
          onClick={() => setScreen('connections')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
            screen === 'connections' || screen === 'likes_received'
              ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
              : 'text-[#5E476B] dark:text-[#C5B2D1]'
          }`}
        >
          <Heart className="h-3 w-3" />
          <span>{tr('nav_connections')}</span>
        </button>
        <button
          type="button"
          onClick={() => setScreen('moments')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
            screen === 'moments'
              ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
              : 'text-[#5E476B] dark:text-[#C5B2D1]'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          <span>{tr('nav_moments')}</span>
        </button>
        <button
          type="button"
          onClick={() => setScreen('help_support')}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
            screen === 'help_support'
              ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
              : 'text-[#5E476B] dark:text-[#C5B2D1]'
          }`}
        >
          <HelpCircle className="h-3 w-3" />
          <span>Help & Support</span>
        </button>
      </div>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-5 sm:px-6 lg:pb-10 lg:pt-7">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#381B45]/10 bg-[#FFF9F7]/95 backdrop-blur-md pb-safe dark:border-white/10 dark:bg-[#14091B]/95 lg:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isTabActive(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScreen(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#FF647C]' : 'text-[#6B5478] dark:text-[#B59EC2]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="max-w-full truncate px-1 text-[10px] font-medium tracking-tight">{tr(tab.dictKey)}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
};
