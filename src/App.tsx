import React, { useState, useEffect, useCallback } from 'react';
import { PlusCircle, Bell, Search } from 'lucide-react';
import {
  ChannelProfile,
  LayoutConfig,
  StudioTab,
  VideoItem,
} from './types/studio';
import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_MONETIZED_CHANNEL,
  DEFAULT_NON_MONETIZED_CHANNEL,
} from './data/defaultChannels';
import { ChannelAvatar } from './components/MediaThumb';
import { DashboardView } from './components/DashboardView';
import { ContentView } from './components/ContentView';
import { AnalyticsView } from './components/AnalyticsView';
import { CommunityView } from './components/CommunityView';
import { EarnView } from './components/EarnView';
import { VideoDetailView } from './components/VideoDetailView';
import { CustomizationHub } from './components/CustomizationHub';
import {
  AccountOverlay,
  AskStudioSheet,
  CreateMediaSheet,
  NotificationsOverlay,
} from './components/Overlays';

const STORAGE_CHANNELS_KEY = 'studio_pro_channels_v1';
const STORAGE_ACTIVE_ID_KEY = 'studio_pro_active_channel_v1';
const STORAGE_LAYOUT_KEY = 'studio_pro_layout_v1';
const STORAGE_THEME_KEY = 'studio_pro_theme_v1';

function loadSavedChannels(): ChannelProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_CHANNELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((ch: ChannelProfile) => {
          if (ch.earnings?.monthlyHistory?.[0]?.month === 'Jul') {
            return {
              ...ch,
              earnings: DEFAULT_MONETIZED_CHANNEL.earnings,
            };
          }
          return ch;
        });
      }
    }
  } catch {
    // ignore storage errors
  }
  return [DEFAULT_NON_MONETIZED_CHANNEL, DEFAULT_MONETIZED_CHANNEL];
}

function loadSavedLayout(): LayoutConfig {
  try {
    const raw = localStorage.getItem(STORAGE_LAYOUT_KEY);
    if (raw) {
      return { ...DEFAULT_LAYOUT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_LAYOUT_CONFIG;
}

// Custom bottom-navigation icons matched to the supplied original YouTube Studio reference.
const DashboardNavIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" {...props}>
    <rect x="4" y="4" width="17" height="17" rx="4.5" />
    <rect x="27" y="4" width="17" height="17" rx="4.5" />
    <rect x="4" y="27" width="17" height="17" rx="4.5" />
    <rect x="27" y="27" width="17" height="17" rx="4.5" />
  </svg>
);
const ContentNavIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M8 13v27a3 3 0 0 0 3 3h25" />
    <rect x="14" y="4" width="29" height="31" rx="3.5" />
    <path d="m25 12 11 7.5L25 27z" fill="currentColor" stroke="none" />
  </svg>
);
const AnalyticsNavIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <rect x="4" y="4" width="40" height="40" rx="4" />
    <path d="M15 32V25M24 32V14M33 32V20" />
  </svg>
);
const CommunityNavIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <circle cx="24" cy="13" r="7" />
    <circle cx="9.5" cy="17" r="5.5" />
    <circle cx="38.5" cy="17" r="5.5" />
    <path d="M10 39c.7-8 5.5-12 14-12s13.3 4 14 12M2.5 36c.4-5.8 3.2-9 8.5-9 2.2 0 4 .5 5.3 1.5M45.5 36c-.4-5.8-3.2-9-8.5-9-2.2 0-4 .5-5.3 1.5" />
  </svg>
);
const EarnNavIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <circle cx="24" cy="24" r="20" />
    <path d="M30 15h-9a5 5 0 0 0 0 10h6a5 5 0 0 1 0 10H17M24 10v28" />
  </svg>
);

const NAV_ITEMS: {
  id: StudioTab;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardNavIcon },
  { id: 'content', label: 'Content', icon: ContentNavIcon },
  { id: 'analytics', label: 'Analytics', icon: AnalyticsNavIcon },
  { id: 'community', label: 'Community', icon: CommunityNavIcon },
  { id: 'earn', label: 'Earn', icon: EarnNavIcon },
];

export default function App() {
  const [channels, setChannels] = useState<ChannelProfile[]>(loadSavedChannels);
  const [activeChannelId, setActiveChannelId] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(STORAGE_ACTIVE_ID_KEY) ||
        DEFAULT_NON_MONETIZED_CHANNEL.id
      );
    } catch {
      return DEFAULT_NON_MONETIZED_CHANNEL.id;
    }
  });
  const [layout, setLayout] = useState<LayoutConfig>(loadSavedLayout);

  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
    };
    applyTheme();
    if (theme !== 'system') return;
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Keep the current session theme if storage is unavailable.
    }
  }, [theme]);

  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<
    'none' | 'notifications' | 'account'
  >('none');
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [askStudioOpen, setAskStudioOpen] = useState(false);
  const [contentSearchOpen, setContentSearchOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [showMonetizationWelcome, setShowMonetizationWelcome] = useState(false);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

  // Check the pending welcome only once when the app starts.
  // Turning monetization on during this session queues it for the next app opening.
  useEffect(() => {
    setShowMonetizationWelcome(
      activeChannel.mode === 'monetized' && Boolean(activeChannel.monetizationWelcomePending)
    );
    // Intentionally run only on initial app load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissMonetizationWelcome = () => {
    setChannels((prev) => prev.map((ch) =>
      ch.id === activeChannel.id
        ? { ...ch, monetizationWelcomePending: false }
        : ch
    ));
    setShowMonetizationWelcome(false);
  };

  const selectedVideo = selectedVideoId
    ? activeChannel.videos.find((v) => v.id === selectedVideoId) || null
    : null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHANNELS_KEY, JSON.stringify(channels));
    } catch {
      // quota exceeded ignore
    }
  }, [channels]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeChannel.id);
    } catch {
      // ignore
    }
  }, [activeChannel.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAYOUT_KEY, JSON.stringify(layout));
    } catch {
      // ignore
    }
  }, [layout]);

  const updateActiveChannel = useCallback(
    (updater: (ch: ChannelProfile) => ChannelProfile) => {
      setChannels((prev) =>
        prev.map((c) => (c.id === activeChannel.id ? updater(c) : c))
      );
    },
    [activeChannel.id]
  );

  const handleSelectChannel = (id: string) => {
    setActiveChannelId(id);
    setSelectedVideoId(null);
  };

  const handleAddChannel = (newCh: ChannelProfile) => {
    setChannels((prev) => {
      const exists = prev.some((c) => c.id === newCh.id);
      if (exists) {
        return prev.map((c) => (c.id === newCh.id ? newCh : c));
      }
      return [newCh, ...prev];
    });
    setActiveChannelId(newCh.id);
    setSelectedVideoId(null);
  };

  const handleDeleteChannel = (id: string) => {
    setChannels((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c.id !== id);
      if (activeChannelId === id && next[0]) {
        setActiveChannelId(next[0].id);
      }
      return next;
    });
  };

  const handleResetAll = () => {
    setChannels([DEFAULT_NON_MONETIZED_CHANNEL, DEFAULT_MONETIZED_CHANNEL]);
    setActiveChannelId(DEFAULT_NON_MONETIZED_CHANNEL.id);
    setLayout(DEFAULT_LAYOUT_CONFIG);
    setSelectedVideoId(null);
    setActiveOverlay('none');
  };

  const handleToggleHeart = (commentId: string) => {
    updateActiveChannel((ch) => ({
      ...ch,
      comments: ch.comments.map((c) =>
        c.id === commentId ? { ...c, hearted: !c.hearted } : c
      ),
    }));
  };

  const handleToggleLike = (commentId: string) => {
    updateActiveChannel((ch) => ({
      ...ch,
      comments: ch.comments.map((c) =>
        c.id === commentId
          ? {
              ...c,
              liked: !c.liked,
              likes: c.liked ? Math.max(0, c.likes - 1) : c.likes + 1,
            }
          : c
      ),
    }));
  };

  const handleAddReply = (commentId: string, text: string) => {
    updateActiveChannel((ch) => ({
      ...ch,
      comments: ch.comments.map((c) =>
        c.id === commentId
          ? {
              ...c,
              replies: [
                ...c.replies,
                {
                  id: `rep-${Date.now()}`,
                  author: ch.handle || ch.name,
                  text,
                  timeAgo: 'Just now',
                },
              ],
            }
          : c
      ),
    }));
  };

  const handleUpdateMonetizationStage = (stage: 'application' | 'review' | 'approved') => {
    updateActiveChannel((ch) => ({ ...ch, monetizationApplicationStage: stage }));
  };

  const handleToggleMonetizedWay = (
    key: keyof ChannelProfile['earnings']['activeWays']
  ) => {
    updateActiveChannel((ch) => ({
      ...ch,
      earnings: {
        ...ch.earnings,
        activeWays: {
          ...ch.earnings.activeWays,
          [key]: !ch.earnings.activeWays[key],
        },
      },
    }));
  };

  const handleSelectVideo = (video: VideoItem) => {
    setSelectedVideoId(video.id);
    setActiveOverlay('none');
  };

  const isInSubView = selectedVideo !== null || activeOverlay !== 'none';
  const useMobileFrame = layout.mobileFrameOnDesktop;

  const renderMainContent = () => {
    if (activeOverlay === 'notifications') {
      return (
        <NotificationsOverlay
          channel={activeChannel}
          onClose={() => setActiveOverlay('none')}
        />
      );
    }

    if (activeOverlay === 'account') {
      return (
        <AccountOverlay
          channels={channels}
          activeChannel={activeChannel}
          layout={layout}
          onSelectChannel={handleSelectChannel}
          onClose={() => setActiveOverlay('none')}
        />
      );
    }

    if (selectedVideo) {
      return (
        <VideoDetailView
          channel={activeChannel}
          video={selectedVideo}
          layout={layout}
          onBack={() => setSelectedVideoId(null)}
          onOpenAskStudio={() => setAskStudioOpen(true)}
          onNavigateCommunity={() => {
            setSelectedVideoId(null);
            setActiveTab('community');
          }}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            channel={activeChannel}
            layout={layout}
            onNavigateTab={(t) => setActiveTab(t)}
            onSelectVideo={handleSelectVideo}
          />
        );
      case 'content':
        return (
          <ContentView
            channel={activeChannel}
            layout={layout}
            searchOpen={contentSearchOpen}
            onCloseSearch={() => setContentSearchOpen(false)}
            onSelectVideo={handleSelectVideo}
          />
        );
      case 'analytics':
        return (
          <AnalyticsView
            channel={activeChannel}
            layout={layout}
            onSelectVideo={handleSelectVideo}
          />
        );
      case 'community':
        return (
          <CommunityView
            channel={activeChannel}
            layout={layout}
            onToggleHeart={handleToggleHeart}
            onToggleLike={handleToggleLike}
            onAddReply={handleAddReply}
          />
        );
      case 'earn':
        return (
          <EarnView
            channel={activeChannel}
            layout={layout}
            onToggleMonetizedWay={handleToggleMonetizedWay}
            onUpdateMonetizationStage={handleUpdateMonetizationStage}
          />
        );
    }
  };

  return (
    <div
      className={`min-h-screen bg-[#0f0f0f] text-[#f1f1f1] ${
        useMobileFrame
          ? 'lg:flex lg:items-center lg:justify-center lg:py-6 lg:bg-[#070707]'
          : ''
      }`}
    >
      <div
        className={`flex flex-col min-h-screen bg-[#0f0f0f] ${
          useMobileFrame
            ? 'w-full lg:w-[412px] lg:min-h-[820px] lg:max-h-[880px] lg:rounded-[34px] lg:border lg:border-white/15 lg:shadow-2xl lg:overflow-hidden relative'
            : 'w-full'
        }`}
      >
        {/* TOP HEADER BAR (Matches Screenshot) */}
        {!isInSubView && (
          <header className="sticky top-0 z-30 h-[52px] bg-[#0f0f0f]/95 backdrop-blur-md px-3 flex items-center justify-between border-b border-white/[0.06] shrink-0">
            {/* Top-left Studio Logo -> The ONLY trigger for Studio Customization */}
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              aria-label="Open Studio Customization"
              className="flex items-center gap-1.5 py-1 pr-2 rounded-lg hover:bg-white/[0.06] active:scale-[0.97] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea6ff]"
            >
              {/* Crisp Studio Red Play Mark */}
              <span className="w-[28px] h-[20px] rounded-[5px] bg-[#ff0033] flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 16 16"
                  className="w-3 h-3 text-white fill-white ml-0.5"
                  aria-hidden="true"
                >
                  <polygon points="4,2.5 13.5,8 4,13.5" />
                </svg>
              </span>
              <span className="font-studio-wordmark text-[22px] font-bold text-white leading-none tracking-tight">
                Studio
              </span>
            </button>

            {/* Right action icons matching screenshot */}
            <div className="flex items-center gap-1">
              {activeTab === 'content' && (
                <button
                  type="button"
                  onClick={() => setContentSearchOpen((v) => !v)}
                  aria-label="Search content"
                  className="w-10 h-10 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
                >
                  <Search className="w-[20px] h-[20px] stroke-[1.8]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCreateSheetOpen(true)}
                aria-label="Create upload"
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <PlusCircle className="w-[21px] h-[21px] stroke-[1.75]" />
              </button>
              <button
                type="button"
                onClick={() => setActiveOverlay('notifications')}
                aria-label="Notifications"
                className="relative w-10 h-10 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <Bell className="w-[21px] h-[21px] stroke-[1.75]" />
                {activeChannel.notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#e51c23] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[#0f0f0f]">
                    {Math.min(9, activeChannel.notifications.length)}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAskStudioOpen(true)}
                aria-label="Ask Studio"
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#ffffff] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[21px] h-[21px] fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 2.5C12.75 7.7 16.3 11.25 21.5 12C16.3 12.75 12.75 16.3 12 21.5C11.25 16.3 7.7 12.75 2.5 12C7.7 11.25 11.25 7.7 12 2.5Z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setActiveOverlay('account')}
                aria-label="Channel account switcher"
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <ChannelAvatar
                  src={activeChannel.avatar}
                  name={activeChannel.name}
                  accent={activeChannel.avatarAccent}
                  size="xs"
                />
              </button>
            </div>
          </header>
        )}

        {/* BODY WRAPPER: Responsive Desktop Left Rail + Scrollable Content */}
        <div
          className={`flex-1 flex ${
            useMobileFrame ? 'overflow-y-auto' : 'lg:flex-row'
          }`}
        >
          {/* Desktop Left Sidebar (hidden on mobile and hidden in Mobile Frame preview) */}
          {!useMobileFrame && (
            <aside className="hidden lg:flex lg:flex-col w-[224px] shrink-0 border-r border-white/[0.07] bg-[#0f0f0f] sticky top-[52px] h-[calc(100vh-52px)] p-3 justify-between">
              <div className="space-y-1">
                <div className="px-2.5 py-2 mb-2 flex items-center gap-2.5">
                  <ChannelAvatar
                    src={activeChannel.avatar}
                    name={activeChannel.name}
                    accent={activeChannel.avatarAccent}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-white truncate">
                      {activeChannel.name}
                    </div>
                    <div className="text-[11px] text-[#aaaaaa] truncate">
                      {activeChannel.mode === 'monetized'
                        ? 'Monetized channel'
                        : 'Non-Monetized'}
                    </div>
                  </div>
                </div>

                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    !isInSubView && activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedVideoId(null);
                        setActiveOverlay('none');
                        setActiveTab(item.id);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-[#212121] text-white'
                          : 'text-[#aaaaaa] hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* MAIN CONTENT CANVAS */}
          <main
            className={`flex-1 min-w-0 px-3 pt-2.5 ${
              useMobileFrame
                ? 'pb-[68px]'
                : 'pb-[72px] lg:pb-8 lg:px-6 lg:max-w-4xl lg:mx-auto'
            }`}
          >
            {renderMainContent()}
          </main>
        </div>

        {/* FIXED BOTTOM TAB BAR — YouTube Studio reference layout */}
        <nav
          aria-label="Studio navigation"
          data-theme-surface="bottom-nav"
          className={` ${
            useMobileFrame
              ? 'sticky bottom-0 left-0 right-0'
              : 'fixed bottom-0 left-0 right-0 lg:hidden'
          } z-30 h-[64px] bg-white border-t border-[#e5e5e5] grid grid-cols-5 items-center shrink-0 px-1`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !isInSubView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedVideoId(null);
                  setActiveOverlay('none');
                  setActiveTab(item.id);
                }}
                data-nav-item
                className={`h-full min-w-0 flex flex-col items-center justify-center gap-[3px] transition-colors ${
                  isActive ? 'text-[#0f0f0f]' : 'text-[#303030] hover:text-black'
                }`}
              >
                <span className={`w-[26px] h-[26px] flex items-center justify-center shrink-0 ${
                  isActive && item.id === 'analytics'
                    ? 'rounded-[3px] bg-[#0f0f0f] text-white'
                    : ''
                }`}>
                  <Icon
                    className={`w-[23px] h-[23px] ${
                      isActive ? 'stroke-[2.4]' : 'stroke-[2]'
                    }`}
                  />
                </span>
                <span className="block max-w-[68px] truncate text-[10px] font-medium leading-[12px] tracking-[-0.15px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {showMonetizationWelcome && activeChannel.mode === 'monetized' && (
        <div className="fixed inset-0 z-[100] h-[100dvh] w-screen overflow-hidden bg-[#17121d]">
          <div className="relative flex h-full min-h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#31005f] via-[#26003f] to-[#171717] px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(42px,env(safe-area-inset-top))] text-center text-white">
            {/* Festive hand-drawn accents from the reference screen */}
            <div className="pointer-events-none absolute left-[8%] top-[11%] -rotate-12 text-5xl font-light text-white">〰</div>
            <div className="pointer-events-none absolute right-[12%] top-[16%] rotate-12 text-3xl text-pink-400">▪</div>
            <div className="pointer-events-none absolute left-[4%] top-[51%] -rotate-12 text-5xl text-white">〰</div>
            <div className="pointer-events-none absolute right-[7%] top-[54%] rotate-12 text-3xl text-pink-300">◁</div>
            <div className="pointer-events-none absolute bottom-[29%] left-[24%] -rotate-12 text-3xl text-pink-400">⌣</div>
            <div className="pointer-events-none absolute bottom-[24%] right-[10%] rotate-6 text-5xl text-white">〰</div>

            <div className="relative z-10 flex shrink-0 items-center justify-center gap-2.5 pt-1">
              <span className="flex h-8 w-10 items-center justify-center rounded-md bg-[#ff0033]">
                <svg viewBox="0 0 16 16" className="ml-0.5 h-5 w-5 fill-white" aria-hidden="true">
                  <polygon points="4,2.5 13.5,8 4,13.5" />
                </svg>
              </span>
              <span className="text-[clamp(1.35rem,5vw,2rem)] font-bold tracking-tight">YouTube Studio</span>
            </div>

            <div className="relative z-10 flex w-full flex-1 flex-col items-center justify-center">
              <div className="flex h-[min(76vw,39vh)] w-[min(76vw,39vh)] max-h-[390px] max-w-[390px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f5f4fb] shadow-[0_10px_45px_rgba(0,0,0,0.18)]">
                <ChannelAvatar
                  src={activeChannel.avatar}
                  name={activeChannel.name}
                  accent={activeChannel.avatarAccent}
                  size="lg"
                  className="!h-full !w-full !border-0 !rounded-full"
                />
              </div>
            </div>

            <div className="relative z-10 w-full shrink-0 pb-1">
              <h1 className="mx-auto max-w-[560px] text-[clamp(1.8rem,7vw,2.7rem)] font-extrabold leading-[1.16] tracking-tight">
                Congrats, you're a<br />YouTube Partner!
              </h1>
              <p className="mx-auto mt-5 max-w-[520px] text-[clamp(1rem,4.2vw,1.25rem)] leading-relaxed text-white/90">
                Your passion can now pay off! Get started by setting up a way to earn.
              </p>
              <div className="mt-7 space-y-5">
                <button
                  type="button"
                  onClick={dismissMonetizationWelcome}
                  className="w-full rounded-full bg-[#f7f7f7] px-5 py-[19px] text-[clamp(1.15rem,4.8vw,1.45rem)] font-medium text-[#171717] shadow-md transition-transform active:scale-[0.98]"
                >
                  Let's go
                </button>
                <button
                  type="button"
                  onClick={dismissMonetizationWelcome}
                  className="w-full rounded-full px-5 py-3 text-[clamp(1rem,4.4vw,1.25rem)] font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Not now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Authentic YT Studio Sheets */}
      {createSheetOpen && (
        <CreateMediaSheet
          channel={activeChannel}
          onClose={() => setCreateSheetOpen(false)}
        />
      )}
      {askStudioOpen && (
        <AskStudioSheet
          channel={activeChannel}
          onClose={() => setAskStudioOpen(false)}
        />
      )}

      {/* STUDIO LOGO CUSTOMIZATION & CHANNEL HUB (Opened ONLY via top-left Studio Logo) */}
      <CustomizationHub
        isOpen={customizeOpen}
        channels={channels}
        activeChannel={activeChannel}
        layout={layout}
        theme={theme}
        onThemeChange={setTheme}
        onClose={() => setCustomizeOpen(false)}
        onSelectChannel={handleSelectChannel}
        onAddChannel={handleAddChannel}
        onDeleteChannel={handleDeleteChannel}
        onUpdateChannel={updateActiveChannel}
        onUpdateLayout={setLayout}
        onResetAll={handleResetAll}
      />
    </div>
  );
    }
