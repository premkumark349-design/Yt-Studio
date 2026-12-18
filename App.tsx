import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutGrid,
  PlaySquare,
  BarChart2,
  Users,
  CircleDollarSign,
  PlusCircle,
  Bell,
  Search,
} from 'lucide-react';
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

const NAV_ITEMS: {
  id: StudioTab;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'content', label: 'Content', icon: PlaySquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'earn', label: 'Earn', icon: CircleDollarSign },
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

  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [showTabSpinner, setShowTabSpinner] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [showPullSpinner, setShowPullSpinner] = useState(false);
  const pullStartY = React.useRef(0);
  const pullActive = React.useRef(false);
  const pullDistanceRef = React.useRef(0);
  const appRootRef = React.useRef<HTMLDivElement>(null);
  const pullResetTimer = React.useRef<number | null>(null);
  const tabChangeCount = React.useRef(0);

  const handleTabChange = (tab: StudioTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);

    // Show a brief Studio-style spinner every third tab change, not every time.
    tabChangeCount.current += 1;
    if (tabChangeCount.current % 3 === 0) {
      setShowTabSpinner(true);
      window.setTimeout(() => setShowTabSpinner(false), 650);
    }
  };
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<
    'none' | 'notifications' | 'account'
  >('none');
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [askStudioOpen, setAskStudioOpen] = useState(false);
  const [contentSearchOpen, setContentSearchOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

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

  useEffect(() => {
    const root = appRootRef.current;
    if (!root) return;
    let startY = 0;
    let pulling = false;
    let distance = 0;

    const scrollContainer = root.querySelector<HTMLElement>('[data-studio-scroll-container]');
    const getScrollTop = () => Math.max(scrollContainer?.scrollTop || 0, window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0);
    const onStart = (event: TouchEvent) => {
      if (isInSubView || getScrollTop() > 0 || event.touches.length !== 1) {
        pulling = false;
        return;
      }
      startY = event.touches[0].clientY;
      distance = 0;
      pulling = true;
    };
    const onMove = (event: TouchEvent) => {
      if (!pulling || event.touches.length !== 1) return;
      const delta = event.touches[0].clientY - startY;
      if (delta <= 0) {
        distance = 0;
        pullDistanceRef.current = 0;
        setPullDistance(0);
        return;
      }
      if (getScrollTop() <= 0) {
        event.preventDefault();
        distance = Math.min(104, delta * 0.65);
        pullDistanceRef.current = distance;
        setPullDistance(distance);
      } else {
        pulling = false;
      }
    };
    const onEnd = () => {
      if (!pulling) return;
      pulling = false;
      if (distance >= 48) {
        setShowPullSpinner(true);
        if (pullResetTimer.current !== null) window.clearTimeout(pullResetTimer.current);
        pullResetTimer.current = window.setTimeout(() => {
          setShowPullSpinner(false);
          setPullDistance(0);
          pullDistanceRef.current = 0;
        }, 850);
      } else {
        setPullDistance(0);
        pullDistanceRef.current = 0;
      }
      distance = 0;
    };

    window.addEventListener('touchstart', onStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onMove, { passive: false, capture: true });
    window.addEventListener('touchend', onEnd, { passive: true, capture: true });
    window.addEventListener('touchcancel', onEnd, { passive: true, capture: true });
    return () => {
      window.removeEventListener('touchstart', onStart, true);
      window.removeEventListener('touchmove', onMove, true);
      window.removeEventListener('touchend', onEnd, true);
      window.removeEventListener('touchcancel', onEnd, true);
    };
  }, [isInSubView]);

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
            handleTabChange('community');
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
            onNavigateTab={handleTabChange}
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
          />
        );
    }
  };

  return (
    <div
      ref={appRootRef}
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
          <header className="sticky top-0 z-30 h-[52px] bg-[#0f0f0f]/95 backdrop-blur-md px-3 flex items-center justify-between border-b border-white/[0.06] shrink-0 shadow-none">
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
                  className="w-10 h-10 flex items-center justify-center rounded-full text-[#f1f1f1] shadow-none [filter:none] hover:bg-white/[0.08] active:scale-95 transition-all"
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
                className="relative w-10 h-10 flex items-center justify-center rounded-full text-[#f1f1f1] shadow-none [filter:none] hover:bg-white/[0.08] active:scale-95 transition-all"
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
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#ffffff] shadow-none [filter:none] hover:bg-white/[0.08] active:scale-95 transition-all"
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
                className="w-10 h-10 flex items-center justify-center rounded-full shadow-none [filter:none] hover:bg-white/[0.08] active:scale-95 transition-all"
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
                        handleTabChange(item.id);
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

        {/* FIXED BOTTOM TAB BAR (Exact 5 tabs matching screenshot) */}
        <nav
          aria-label="Studio navigation"
          className={`${
            useMobileFrame
              ? 'sticky bottom-0 left-0 right-0'
              : 'fixed bottom-0 left-0 right-0 lg:hidden'
          } z-30 h-[56px] bg-[#0f0f0f]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 items-center shrink-0`}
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
                  handleTabChange(item.id);
                }}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-white' : 'text-[#909090] hover:text-[#cccccc]'
                }`}
              >
                <Icon
                  className={`w-[20px] h-[20px] ${
                    isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'
                  }`}
                />
                <span className="text-[10px] font-medium leading-none tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {(showTabSpinner || showPullSpinner || pullDistance > 0) && (
        <div
          className="fixed left-1/2 z-[60] -translate-x-1/2 pointer-events-none transition-[top,opacity] duration-150"
          style={{ top: showPullSpinner ? 72 : Math.max(58, 58 + pullDistance * 0.35), opacity: showPullSpinner || pullDistance > 0 ? 1 : 0 }}
          aria-hidden="true"
        >
          <div className={`h-8 w-8 rounded-full border-[3px] border-white/25 border-t-white shadow-[0_2px_12px_rgba(0,0,0,0.35)] ${showTabSpinner || showPullSpinner ? 'animate-spin' : ''}`} />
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
