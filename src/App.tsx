import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PlusCircle, Bell, Search, ChevronLeft, ChevronRight } from 'lucide-react';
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
import { VideoEditView } from './components/VideoEditView';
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
          let next = ch;
          if (ch.earnings?.monthlyHistory?.[0]?.month === 'Jul') {
            next = {
              ...next,
              earnings: DEFAULT_MONETIZED_CHANNEL.earnings,
            };
          }
          const geo = next.analytics?.topGeographies;
          const isOldSeedGeo =
            !geo ||
            geo.length === 0 ||
            (geo[0]?.label === 'India' &&
              geo[0]?.percent === 45 &&
              geo[1]?.label === 'United States' &&
              geo[2]?.label === 'Philippines');
          if (isOldSeedGeo) {
            next = {
              ...next,
              analytics: {
                ...next.analytics,
                topGeographies:
                  next.mode === 'monetized'
                    ? DEFAULT_MONETIZED_CHANNEL.analytics.topGeographies
                    : DEFAULT_NON_MONETIZED_CHANNEL.analytics.topGeographies,
              },
            };
          }
          return next;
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

type NavIconProps = React.SVGProps<SVGSVGElement> & { active?: boolean };

// Navigation icons matched to the YouTube Studio mobile screenshot.
const DashboardNavIcon = ({ active, ...props }: NavIconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    {active ? (
      <g fill="currentColor">
        <rect x="3" y="3" width="8" height="10" rx="2.2" />
        <rect x="13" y="3" width="8" height="6" rx="2.2" />
        <rect x="13" y="11" width="8" height="10" rx="2.2" />
        <rect x="3" y="15" width="8" height="6" rx="2.2" />
      </g>
    ) : (
      <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
        <rect x="3.5" y="3.5" width="7" height="9" rx="1.8" />
        <rect x="13.5" y="3.5" width="7" height="5.5" rx="1.8" />
        <rect x="13.5" y="11.5" width="7" height="9" rx="1.8" />
        <rect x="3.5" y="15" width="7" height="5.5" rx="1.8" />
      </g>
    )}
  </svg>
);

const ContentNavIcon = ({ active, ...props }: NavIconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path
      d="M4.2 8.2v9.6a2 2 0 0 0 2 2h10.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x="7.2"
      y="3.8"
      width="13"
      height="13"
      rx="2"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.85"
    />
    <path
      d="m11.8 7.6 4.8 2.7-4.8 2.7V7.6z"
      fill={active ? '#ffffff' : 'currentColor'}
      className={active ? 'nav-cutout' : undefined}
    />
  </svg>
);

const AnalyticsNavIcon = ({ active, ...props }: NavIconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="2.6"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.85"
    />
    <rect
      x="7.1"
      y="12.6"
      width="2.2"
      height="4.8"
      rx="0.5"
      fill={active ? '#ffffff' : 'currentColor'}
      className={active ? 'nav-cutout' : undefined}
    />
    <rect
      x="10.9"
      y="7.4"
      width="2.2"
      height="10"
      rx="0.5"
      fill={active ? '#ffffff' : 'currentColor'}
      className={active ? 'nav-cutout' : undefined}
    />
    <rect
      x="14.7"
      y="10.3"
      width="2.2"
      height="7.1"
      rx="0.5"
      fill={active ? '#ffffff' : 'currentColor'}
      className={active ? 'nav-cutout' : undefined}
    />
  </svg>
);

const CommunityNavIcon = ({ active, ...props }: NavIconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    {active ? (
      <g fill="currentColor">
        <circle cx="12" cy="7.5" r="3" />
        <circle cx="5.7" cy="9.2" r="2.2" />
        <circle cx="18.3" cy="9.2" r="2.2" />
        <path d="M6.3 19.2c.4-3.6 2.5-5.8 5.7-5.8s5.3 2.2 5.7 5.8H6.3Z" />
        <path d="M2 18.4c.3-2.6 1.5-4.3 3.7-4.5-.5.8-.9 2-1.1 3.3l-.1 1.2H2Zm20 0h-2.5l-.1-1.2c-.2-1.3-.6-2.5-1.1-3.3 2.2.2 3.4 1.9 3.7 4.5Z" />
      </g>
    ) : (
      <g fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="7.2" r="2.9" />
        <circle cx="5.6" cy="9.1" r="2.1" />
        <circle cx="18.4" cy="9.1" r="2.1" />
        <path d="M6.6 19c.3-3.5 2.4-5.4 5.4-5.4s5.1 1.9 5.4 5.4" />
        <path d="M2.4 18.3c.2-2.4 1.5-3.9 3.6-4.1" />
        <path d="M21.6 18.3c-.2-2.4-1.5-3.9-3.6-4.1" />
      </g>
    )}
  </svg>
);

const EarnNavIcon = ({ active, ...props }: NavIconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    {active ? (
      <>
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path
          d="M14.35 10.05c-.22-.82-1.05-1.3-2.3-1.3-1.38 0-2.42.58-2.42 1.62 0 1.08.88 1.5 2.42 1.85 1.58.36 2.52.86 2.52 2.08 0 1.12-1.06 1.72-2.55 1.72-1.38 0-2.4-.52-2.62-1.52M12 6.4v2.45M12 15.45v2.15"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.82"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="nav-cutout-stroke"
        />
      </>
    ) : (
      <>
        <circle
          cx="12"
          cy="12"
          r="9.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M14.2 10.15c-.2-.77-.99-1.22-2.16-1.22-1.3 0-2.27.54-2.27 1.52 0 1.02.83 1.41 2.27 1.74 1.49.34 2.38.81 2.38 1.96 0 1.05-1 1.62-2.4 1.62-1.3 0-2.26-.49-2.46-1.43M12 6.7v2.3M12 15.25v2.05"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.62"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </svg>
);

const NAV_ITEMS: {
  id: StudioTab;
  label: string;
  icon: React.ComponentType<NavIconProps>;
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
      const surfaceBg = resolved === 'light' ? '#ffffff' : '#0f0f0f';
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      document.body.style.backgroundColor = surfaceBg;

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', surfaceBg);
      }
      const statusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      if (statusMeta) {
        statusMeta.setAttribute(
          'content',
          resolved === 'light' ? 'default' : 'black-translucent'
        );
      }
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
  const [isEditingVideo, setIsEditingVideo] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<
    'none' | 'notifications' | 'account'
  >('none');
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [askStudioOpen, setAskStudioOpen] = useState(false);
  const [contentSearchOpen, setContentSearchOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [showMonetizationWelcome, setShowMonetizationWelcome] = useState(false);
  const [isTabLoading, setIsTabLoading] = useState(false);
  const tabLoadTimerRef = useRef<number | null>(null);
  const [notificationBadgeCount, setNotificationBadgeCount] = useState<number>(() => {
    const initial = channels.find((c) => c.id === activeChannelId) || channels[0];
    return Math.min(9, Math.max(0, initial?.notifications.length ?? 0));
  });

  const triggerViewRefresh = useCallback((durationMs = 520) => {
    if (tabLoadTimerRef.current !== null) {
      window.clearTimeout(tabLoadTimerRef.current);
    }
    setIsTabLoading(true);
    tabLoadTimerRef.current = window.setTimeout(() => {
      setIsTabLoading(false);
      tabLoadTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (tabLoadTimerRef.current !== null) {
        window.clearTimeout(tabLoadTimerRef.current);
      }
    };
  }, []);

  const tabHistoryRef = useRef<StudioTab[]>([]);
  const subBackHandlerRef = useRef<(() => boolean) | null>(null);
  const registerSubBack = useCallback((fn: (() => boolean) | null) => {
    subBackHandlerRef.current = fn;
  }, []);

  const navigateToTab = useCallback(
    (tab: StudioTab) => {
      const leavingSubView = selectedVideoId !== null || activeOverlay !== 'none';
      if (tab === activeTab && !leavingSubView) return;
      if (tab !== activeTab) {
        tabHistoryRef.current = [...tabHistoryRef.current.slice(-12), activeTab];
      }
      setSelectedVideoId(null);
      setIsEditingVideo(false);
      setActiveOverlay('none');
      setActiveTab(tab);
      triggerViewRefresh(500);
    },
    [activeTab, activeOverlay, selectedVideoId, triggerViewRefresh]
  );

  // Unified back action used by Android system/edge back (popstate) & in-app swipe gesture
  const handleSystemBack = useCallback((): boolean => {
    if (askStudioOpen) {
      setAskStudioOpen(false);
      return true;
    }
    if (createSheetOpen) {
      setCreateSheetOpen(false);
      return true;
    }
    if (customizeOpen) {
      setCustomizeOpen(false);
      return true;
    }
    if (contentSearchOpen) {
      setContentSearchOpen(false);
      return true;
    }
    if (subBackHandlerRef.current && subBackHandlerRef.current()) {
      return true;
    }
    if (isEditingVideo) {
      setIsEditingVideo(false);
      return true;
    }
    if (selectedVideoId !== null) {
      setSelectedVideoId(null);
      triggerViewRefresh(360);
      return true;
    }
    if (activeOverlay !== 'none') {
      setActiveOverlay('none');
      return true;
    }
    if (tabHistoryRef.current.length > 0) {
      const nextHistory = [...tabHistoryRef.current];
      const prevTab = nextHistory.pop()!;
      tabHistoryRef.current = nextHistory;
      setActiveTab(prevTab);
      triggerViewRefresh(380);
      return true;
    }
    if (activeTab !== 'dashboard') {
      setActiveTab('dashboard');
      triggerViewRefresh(380);
      return true;
    }
    return false;
  }, [
    askStudioOpen,
    createSheetOpen,
    customizeOpen,
    contentSearchOpen,
    isEditingVideo,
    selectedVideoId,
    activeOverlay,
    activeTab,
    triggerViewRefresh,
  ]);

  const hasBackTarget =
    askStudioOpen ||
    createSheetOpen ||
    customizeOpen ||
    contentSearchOpen ||
    isEditingVideo ||
    selectedVideoId !== null ||
    activeOverlay !== 'none' ||
    activeTab !== 'dashboard' ||
    tabHistoryRef.current.length > 0;

  const handleBackRef = useRef(handleSystemBack);
  handleBackRef.current = handleSystemBack;
  const hasBackTargetRef = useRef(hasBackTarget);
  hasBackTargetRef.current = hasBackTarget;
  const historyGuardPushedRef = useRef(false);

  useEffect(() => {
    if (hasBackTarget && !historyGuardPushedRef.current) {
      window.history.pushState({ studioGuard: true }, '');
      historyGuardPushedRef.current = true;
    } else if (!hasBackTarget) {
      historyGuardPushedRef.current = false;
    }
  }, [hasBackTarget]);

  useEffect(() => {
    const onPopState = () => {
      historyGuardPushedRef.current = false;
      const handled = handleBackRef.current();
      if (handled) {
        // Re-arm guard after state flushes if we still have screens/tabs below
        window.setTimeout(() => {
          if (hasBackTargetRef.current && !historyGuardPushedRef.current) {
            window.history.pushState({ studioGuard: true }, '');
            historyGuardPushedRef.current = true;
          }
        }, 0);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Custom left & right screen-edge swipe-back gesture with Android chevron pill
  const EDGE_ZONE = 30;
  const EDGE_BACK_THRESHOLD = 52;
  const [edgeSwipe, setEdgeSwipe] = useState<{
    side: 'left' | 'right';
    progress: number;
    y: number;
  } | null>(null);
  const edgeStartRef = useRef<{
    side: 'left' | 'right';
    x: number;
    y: number;
    decided: boolean;
    active: boolean;
    progress: number;
  } | null>(null);
  const appFrameRef = useRef<HTMLDivElement | null>(null);

  const handleEdgeTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1 || !hasBackTargetRef.current) {
      edgeStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    const rect = appFrameRef.current?.getBoundingClientRect();
    const leftEdge = rect ? rect.left : 0;
    const rightEdge = rect ? rect.right : window.innerWidth;
    const distLeft = t.clientX - leftEdge;
    const distRight = rightEdge - t.clientX;
    if (distLeft <= EDGE_ZONE) {
      edgeStartRef.current = {
        side: 'left',
        x: t.clientX,
        y: t.clientY,
        decided: false,
        active: false,
        progress: 0,
      };
    } else if (distRight <= EDGE_ZONE) {
      edgeStartRef.current = {
        side: 'right',
        x: t.clientX,
        y: t.clientY,
        decided: false,
        active: false,
        progress: 0,
      };
    } else {
      edgeStartRef.current = null;
    }
  };

  const handleEdgeTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = edgeStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const inward = start.side === 'left' ? dx : -dx;

    if (!start.decided) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.decided = true;
      if (inward > 4 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        start.active = true;
      } else {
        edgeStartRef.current = null;
        return;
      }
    }
    if (!start.active) return;

    const progress = Math.max(0, Math.min(82, inward));
    start.progress = progress;
    setEdgeSwipe({ side: start.side, progress, y: t.clientY });
  };

  const handleEdgeTouchEnd = () => {
    const start = edgeStartRef.current;
    edgeStartRef.current = null;
    setEdgeSwipe(null);
    if (start && start.active && start.progress >= EDGE_BACK_THRESHOLD) {
      handleBackRef.current();
    }
  };

  const handleNotificationTap = () => {
    setNotificationBadgeCount((prev) => {
      let next = Math.floor(Math.random() * 9) + 1;
      while (next === prev) {
        next = Math.floor(Math.random() * 9) + 1;
      }
      return next;
    });
    setActiveOverlay('notifications');
  };

  // Pull-to-refresh (visual fake refresh animation)
  const PULL_THRESHOLD = 58;
  const MAX_PULL = 88;
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pullStartYRef = useRef<number | null>(null);
  const pullStartXRef = useRef<number | null>(null);
  const pullActiveRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const isAtTop = useCallback(() => {
    const containerTop = scrollContainerRef.current?.scrollTop ?? 0;
    const windowTop = window.scrollY || document.documentElement.scrollTop || 0;
    return containerTop <= 1 && windowTop <= 1;
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      isRefreshing ||
      customizeOpen ||
      createSheetOpen ||
      askStudioOpen ||
      showMonetizationWelcome ||
      activeOverlay !== 'none' ||
      !isAtTop()
    ) {
      pullActiveRef.current = false;
      pullStartYRef.current = null;
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    pullStartYRef.current = touch.clientY;
    pullStartXRef.current = touch.clientX;
    pullActiveRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null || pullStartXRef.current === null || isRefreshing) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    const dy = touch.clientY - pullStartYRef.current;
    const dx = touch.clientX - pullStartXRef.current;

    if (!pullActiveRef.current) {
      if (dy <= 6) return;
      if (Math.abs(dx) > Math.abs(dy) || !isAtTop()) {
        pullStartYRef.current = null;
        return;
      }
      pullActiveRef.current = true;
    }

    if (dy <= 0) {
      pullDistanceRef.current = 0;
      setPullDistance(0);
      return;
    }

    const damped = Math.min(MAX_PULL, dy * 0.52);
    pullDistanceRef.current = damped;
    setPullDistance(damped);
  };

  const getRealisticViewBump = (views: number, idx: number, isFocused: boolean): number => {
    const recencyFactor = isFocused ? 1 : idx === 0 ? 1 : idx === 1 ? 0.55 : idx === 2 ? 0.3 : 0.08;
    if (views <= 20) return isFocused || idx === 0 ? 1 : 0;
    if (views < 500) {
      return Math.max(
        isFocused || idx === 0 ? 1 : 0,
        Math.round((1 + Math.random() * 4) * recencyFactor)
      );
    }
    if (views < 5000) {
      return Math.max(
        isFocused || idx === 0 ? 3 : 0,
        Math.round((6 + Math.random() * 18) * recencyFactor)
      );
    }
    if (views < 50000) {
      return Math.max(
        isFocused || idx === 0 ? 15 : 0,
        Math.round((30 + Math.random() * 110) * recencyFactor)
      );
    }
    if (views < 500000) {
      return Math.max(
        isFocused || idx === 0 ? 40 : 0,
        Math.round((80 + Math.random() * 240) * recencyFactor)
      );
    }
    return Math.max(
      isFocused || idx === 0 ? 90 : 0,
      Math.round((140 + Math.random() * 480) * recencyFactor)
    );
  };

  const applyRealisticRefreshBump = (targetChannelId: string, targetVideoId: string | null) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== targetChannelId) return ch;

        let totalAddedViews = 0;
        let totalAddedLikes = 0;
        let totalAddedWatchHours = 0;

        const nextVideos = ch.videos.map((video, idx) => {
          const isFocused = !!targetVideoId && video.id === targetVideoId;
          const shouldBump =
            isFocused || idx < 3 || Math.random() < 0.35;
          if (!shouldBump) return video;

          const viewBump = getRealisticViewBump(video.views, idx, isFocused);
          if (viewBump <= 0) return video;

          const likeBump =
            !video.likesUnavailable && Math.random() < 0.45
              ? Math.max(1, Math.round(viewBump * (0.008 + Math.random() * 0.018)))
              : 0;

          totalAddedViews += viewBump;
          totalAddedLikes += likeBump;
          // Estimate watch time from new views using the app's existing per-view assumptions.
          totalAddedWatchHours += viewBump * (video.isShort ? 0.004 : 0.045);

          const nextRealtimeBars =
            video.realtime48hBars && video.realtime48hBars.length > 0
              ? video.realtime48hBars.map((val, bIdx, arr) =>
                  bIdx === arr.length - 1 ? val + viewBump : val
                )
              : video.realtime48hBars;

          return {
            ...video,
            views: video.views + viewBump,
            realtimeViews48h: video.realtimeViews48h + viewBump,
            likes: video.likes + likeBump,
            realtime48hBars: nextRealtimeBars,
          };
        });

        if (totalAddedViews <= 0) {
          totalAddedViews = Math.max(5, Math.round(8 + Math.random() * 20));
        }

        // Keep the simulated refresh movement visible at one-decimal precision.
        // When views increase, add at least 0.1 hour so the dashboard does not remain at 0.0.
        const watchHoursBump =
          totalAddedViews > 0 ? Math.max(0.1, Number(totalAddedWatchHours.toFixed(1))) : 0;
        const engagedBump = Math.round(totalAddedViews * (0.48 + Math.random() * 0.14));
        const subBump =
          !ch.subscribersUnavailable && totalAddedViews >= 40 && Math.random() < 0.25 ? 1 : 0;

        const nextViewsSeries =
          ch.analytics.viewsSeries.length > 0
            ? ch.analytics.viewsSeries.map((val, i, arr) =>
                i === arr.length - 1 ? val + totalAddedViews : val
              )
            : ch.analytics.viewsSeries;

        const nextRealtimeBars =
          ch.analytics.realtime48hBars.length > 0
            ? ch.analytics.realtime48hBars.map((val, i, arr) =>
                i === arr.length - 1 ? val + totalAddedViews : val
              )
            : ch.analytics.realtime48hBars;

        return {
          ...ch,
          subscribers: ch.subscribers + subBump,
          videos: nextVideos,
          analytics: {
            ...ch.analytics,
            views28d: ch.analytics.views28d + totalAddedViews,
            realtimeViews48h: ch.analytics.realtimeViews48h + totalAddedViews,
            engagedViews28d: ch.analytics.engagedViews28d + engagedBump,
            watchTimeHours28d: ch.analytics.watchTimeHours28d + watchHoursBump,
            watchTimeSeries: ch.analytics.watchTimeSeries.length > 0
              ? ch.analytics.watchTimeSeries.map((val, i, arr) =>
                  i === arr.length - 1 ? val + watchHoursBump : val
                )
              : ch.analytics.watchTimeSeries,
            likes28d: ch.analytics.likes28d + totalAddedLikes,
            subscribers28d: ch.analytics.subscribers28d + subBump,
            viewsSeries: nextViewsSeries,
            realtime48hBars: nextRealtimeBars,
          },
        };
      })
    );
  };

  const handleTouchEnd = () => {
    const reached = pullActiveRef.current && pullDistanceRef.current >= PULL_THRESHOLD;
    pullStartYRef.current = null;
    pullStartXRef.current = null;
    pullActiveRef.current = false;

    if (reached) {
      const targetChannelId = activeChannelId;
      const targetVideoId = selectedVideoId;
      setIsRefreshing(true);
      pullDistanceRef.current = PULL_THRESHOLD;
      setPullDistance(PULL_THRESHOLD);
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = window.setTimeout(() => {
        applyRealisticRefreshBump(targetChannelId, targetVideoId);
        setIsRefreshing(false);
        pullDistanceRef.current = 0;
        setPullDistance(0);
        refreshTimerRef.current = null;
      }, 1150);
    } else {
      pullDistanceRef.current = 0;
      setPullDistance(0);
    }
  };

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

  useEffect(() => {
    setNotificationBadgeCount(Math.min(9, Math.max(0, activeChannel.notifications.length)));
  }, [activeChannel.id]);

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
    setIsEditingVideo(false);
    setActiveOverlay('none');
    triggerViewRefresh(560);
  };

  const handleUpdateVideo = useCallback(
    (updated: VideoItem) => {
      updateActiveChannel((ch) => ({
        ...ch,
        videos: ch.videos.map((v) => (v.id === updated.id ? updated : v)),
      }));
      setIsEditingVideo(false);
    },
    [updateActiveChannel]
  );

  const handleBackfillDurations = useCallback(
    (durations: Record<string, string>) => {
      updateActiveChannel((ch) => ({
        ...ch,
        videos: ch.videos.map((v) =>
          !v.duration?.trim() && durations[v.id]
            ? { ...v, duration: durations[v.id] }
            : v
        ),
      }));
    },
    [updateActiveChannel]
  );

  const isInSubView = selectedVideo !== null || activeOverlay !== 'none';
  const useMobileFrame = layout.mobileFrameOnDesktop;

  const renderMainContent = () => {
    if (isTabLoading) {
      if (activeTab === 'analytics' && !selectedVideo && activeOverlay === 'none') {
        return (
          <div role="status" aria-label="Loading analytics" className="space-y-4 pt-1 pb-6 animate-pulse">
            <div className="studio-skeleton h-[184px] w-full rounded-[16px]" />
            <div className="studio-skeleton h-[10px] w-14 rounded-full mx-auto" />
            <div className="studio-skeleton h-[184px] w-full rounded-[16px]" />
            <div className="studio-skeleton h-[184px] w-full rounded-[16px]" />
          </div>
        );
      }
      return (
        <div
          role="status"
          aria-label="Loading view"
          className={`flex flex-col items-center justify-center ${
            useMobileFrame ? 'min-h-[640px]' : 'min-h-[calc(100vh-148px)]'
          }`}
        >
          <svg
            viewBox="0 0 40 40"
            className="studio-view-spinner w-[38px] h-[38px] animate-spin"
            aria-hidden="true"
          >
            <circle
              cx="20"
              cy="20"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="68 28"
            />
          </svg>
        </div>
      );
    }

    if (activeOverlay === 'notifications') {
      return (
        <NotificationsOverlay
          channel={activeChannel}
          onClose={() => setActiveOverlay('none')}
          onOpenAskStudio={() => setAskStudioOpen(true)}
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
          onManageAccounts={() => {
            setActiveOverlay('none');
            setCustomizeOpen(true);
          }}
          onOpenAskStudio={() => setAskStudioOpen(true)}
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
          onBack={() => {
            setSelectedVideoId(null);
            setIsEditingVideo(false);
            triggerViewRefresh(420);
          }}
          onOpenAskStudio={() => setAskStudioOpen(true)}
          onNavigateCommunity={() => navigateToTab('community')}
          onEditVideo={() => setIsEditingVideo(true)}
          onRegisterBack={registerSubBack}
        />
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            channel={activeChannel}
            layout={layout}
            onNavigateTab={navigateToTab}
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
            onBackfillDurations={handleBackfillDurations}
          />
        );
      case 'analytics':
        return (
          <AnalyticsView
            channel={activeChannel}
            layout={layout}
            onSelectVideo={handleSelectVideo}
            onOpenAskStudio={() => setAskStudioOpen(true)}
            onRegisterBack={registerSubBack}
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
        ref={appFrameRef}
        onTouchStartCapture={handleEdgeTouchStart}
        onTouchMoveCapture={handleEdgeTouchMove}
        onTouchEndCapture={handleEdgeTouchEnd}
        onTouchCancelCapture={handleEdgeTouchEnd}
        className={`flex flex-col min-h-[100dvh] bg-[#0f0f0f] relative ${
          useMobileFrame
            ? 'w-full lg:w-[412px] lg:min-h-[820px] lg:max-h-[880px] lg:rounded-[34px] lg:border lg:border-white/15 lg:shadow-2xl lg:overflow-hidden'
            : 'w-full'
        }`}
      >
        {/* Android Left/Right Edge Swipe-Back Visual Pill */}
        {edgeSwipe && (
          <div
            aria-hidden="true"
            className={`edge-back-pill pointer-events-none fixed z-[120] flex items-center justify-center w-[42px] h-[52px] rounded-full shadow-lg transition-colors ${
              edgeSwipe.progress >= EDGE_BACK_THRESHOLD ? 'is-ready' : ''
            }`}
            style={{
              top: `${Math.max(72, Math.min(window.innerHeight - 100, edgeSwipe.y - 26))}px`,
              [edgeSwipe.side]: `${Math.max(-24, edgeSwipe.progress * 0.55 - 24)}px`,
              opacity: Math.min(1, edgeSwipe.progress / 28),
              transform: `scale(${0.85 + Math.min(0.2, (edgeSwipe.progress / EDGE_BACK_THRESHOLD) * 0.2)})`,
            }}
          >
            {edgeSwipe.side === 'left' ? (
              <ChevronLeft className="w-6 h-6" strokeWidth={2.4} />
            ) : (
              <ChevronRight className="w-6 h-6" strokeWidth={2.4} />
            )}
          </div>
        )}

        {selectedVideo && isEditingVideo ? (
          <VideoEditView
            video={selectedVideo}
            allVideos={activeChannel.videos}
            onBack={() => setIsEditingVideo(false)}
            onSave={handleUpdateVideo}
            onOpenAskStudio={() => setAskStudioOpen(true)}
            onRegisterBack={registerSubBack}
          />
        ) : (
        <>
        {/* TOP HEADER BAR (Matches Screenshot) — scrolls up naturally with the page */}
        {!isInSubView && !useMobileFrame && (
          <header className="app-top-header relative z-30 h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[#0f0f0f] px-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
            {/* Top-left Studio Logo -> The ONLY trigger for Studio Customization */}
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              aria-label="Open Studio Customization"
              className="flex items-center gap-1.5 py-1 pr-2 rounded-lg hover:bg-white/[0.06] active:scale-[0.97] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea6ff]"
            >
              {/* Crisp Studio Red Play Mark */}
              <span className="w-[31px] h-[22px] rounded-[6px] bg-[#ff0033] flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 16 16"
                  className="w-3.5 h-3.5 text-white fill-white ml-0.5"
                  aria-hidden="true"
                >
                  <polygon points="4,2.5 13.5,8 4,13.5" />
                </svg>
              </span>
              <span className="font-studio-wordmark text-[24px] font-bold text-white leading-none tracking-[-0.02em]">
                Studio
              </span>
            </button>

            {/* Right action icons matching screenshot */}
            <div className="flex items-center gap-2">
              {activeTab === 'content' && (
                <button
                  type="button"
                  onClick={() => setContentSearchOpen((v) => !v)}
                  aria-label="Search content"
                  className="w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
                >
                  <Search className="w-[22px] h-[22px] stroke-[1.9]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCreateSheetOpen(true)}
                aria-label="Create upload"
                className="w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <PlusCircle className="w-[24px] h-[24px] stroke-[1.85]" />
              </button>
              <button
                type="button"
                onClick={handleNotificationTap}
                aria-label="Notifications"
                className="relative w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <Bell className="w-[24px] h-[24px] stroke-[1.85]" />
                {notificationBadgeCount > 0 && (
                  <span className="notification-badge absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#e51c23] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[#0f0f0f] tabular-nums">
                    {notificationBadgeCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setAskStudioOpen(true)}
                aria-label="Ask Studio"
                className="w-9 h-9 flex items-center justify-center rounded-full text-[#ffffff] hover:bg-white/[0.08] active:scale-95 transition-all"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[25px] h-[25px] fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 2.2C12.75 7.5 16.5 11.25 21.8 12C16.5 12.75 12.75 16.5 12 21.8C11.25 16.5 7.5 12.75 2.2 12C7.5 11.25 11.25 7.5 12 2.2Z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setActiveOverlay('account')}
                aria-label="Channel account switcher"
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/[0.08] active:scale-95 transition-all"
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
          ref={scrollContainerRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className={`relative flex-1 flex ${
            useMobileFrame ? 'flex-col overflow-y-auto' : 'lg:flex-row'
          }`}
        >
          {/* Inside Mobile Frame preview, place top header inside the scrollable area so it scrolls away cleanly */}
          {!isInSubView && useMobileFrame && (
            <header className="app-top-header relative z-30 h-[56px] bg-[#0f0f0f] px-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                aria-label="Open Studio Customization"
                className="flex items-center gap-1.5 py-1 pr-2 rounded-lg hover:bg-white/[0.06] active:scale-[0.97] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea6ff]"
              >
                <span className="w-[31px] h-[22px] rounded-[6px] bg-[#ff0033] flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 16 16"
                    className="w-3.5 h-3.5 text-white fill-white ml-0.5"
                    aria-hidden="true"
                  >
                    <polygon points="4,2.5 13.5,8 4,13.5" />
                  </svg>
                </span>
                <span className="font-studio-wordmark text-[24px] font-bold text-white leading-none tracking-[-0.02em]">
                  Studio
                </span>
              </button>

              <div className="flex items-center gap-2">
                {activeTab === 'content' && (
                  <button
                    type="button"
                    onClick={() => setContentSearchOpen((v) => !v)}
                    aria-label="Search content"
                    className="w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
                  >
                    <Search className="w-[22px] h-[22px] stroke-[1.9]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCreateSheetOpen(true)}
                  aria-label="Create upload"
                  className="w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
                >
                  <PlusCircle className="w-[24px] h-[24px] stroke-[1.85]" />
                </button>
                <button
                  type="button"
                  onClick={handleNotificationTap}
                  aria-label="Notifications"
                  className="relative w-9 h-9 flex items-center justify-center rounded-full text-[#f1f1f1] hover:bg-white/[0.08] active:scale-95 transition-all"
                >
                  <Bell className="w-[24px] h-[24px] stroke-[1.85]" />
                  {notificationBadgeCount > 0 && (
                    <span className="notification-badge absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#e51c23] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[#0f0f0f] tabular-nums">
                      {notificationBadgeCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAskStudioOpen(true)}
                  aria-label="Ask Studio"
                  className="w-9 h-9 flex items-center justify-center rounded-full text-[#ffffff] hover:bg-white/[0.08] active:scale-95 transition-all"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[25px] h-[25px] fill-current"
                    aria-hidden="true"
                  >
                    <path d="M12 2.2C12.75 7.5 16.5 11.25 21.8 12C16.5 12.75 12.75 16.5 12 21.8C11.25 16.5 7.5 12.75 2.2 12C7.5 11.25 11.25 7.5 12 2.2Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOverlay('account')}
                  aria-label="Channel account switcher"
                  className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/[0.08] active:scale-95 transition-all"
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
          {/* Pull-to-refresh floating Material spinner */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-0 right-0 top-[calc(56px+env(safe-area-inset-top))] z-40 flex justify-center lg:absolute lg:top-0"
            style={{
              transform: `translateY(${
                isRefreshing || pullDistance > 0
                  ? Math.max(-44, pullDistance - 44)
                  : -48
              }px)`,
              opacity: isRefreshing
                ? 1
                : Math.min(1, Math.max(0, pullDistance / (PULL_THRESHOLD * 0.75))),
              transition:
                pullActiveRef.current && !isRefreshing
                  ? 'none'
                  : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
            }}
          >
            <div className="pull-refresh-badge w-10 h-10 rounded-full bg-[#272727] border border-white/10 shadow-[0_3px_12px_rgba(0,0,0,0.24)] flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                className={`w-[22px] h-[22px] ${isRefreshing ? 'animate-spin' : ''}`}
                style={
                  isRefreshing
                    ? undefined
                    : {
                        transform: `rotate(${(pullDistance / PULL_THRESHOLD) * 280}deg)`,
                      }
                }
              >
                <circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray={isRefreshing ? '36 22' : `${Math.min(40, (pullDistance / PULL_THRESHOLD) * 40)} 54`}
                />
              </svg>
            </div>
          </div>

          {/* Desktop Left Sidebar (hidden on mobile and hidden in Mobile Frame preview) */}
          {!useMobileFrame && (
            <aside className="hidden lg:flex lg:flex-col w-[224px] shrink-0 border-r border-white/[0.07] bg-[#0f0f0f] sticky top-[56px] h-[calc(100vh-56px)] p-3 justify-between">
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
                      onClick={() => navigateToTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-[#212121] text-white'
                          : 'text-[#aaaaaa] hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon active={active} className="w-[20px] h-[20px] shrink-0" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* MAIN CONTENT CANVAS */}
          <main
            className={`flex-1 min-w-0 px-4 pt-2 ${
              useMobileFrame
                ? 'pb-[64px]'
                : 'pb-[68px] lg:pb-8 lg:px-6 lg:max-w-4xl lg:mx-auto'
            }`}
          >
            {renderMainContent()}
          </main>
        </div>

        {/* FIXED BOTTOM TAB BAR — exact YouTube Studio mobile screenshot match */}
        <nav
          aria-label="Studio navigation"
          data-theme-surface="bottom-nav"
          className={`${
            useMobileFrame
              ? 'sticky bottom-0 left-0 right-0'
              : 'fixed bottom-0 left-0 right-0 lg:hidden'
          } z-30 min-h-[49px] pb-[env(safe-area-inset-bottom)] bg-white border-t border-[#e5e5e5] grid grid-cols-5 items-stretch shrink-0`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !isInSubView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => navigateToTab(item.id)}
                data-nav-item
                aria-current={isActive ? 'page' : undefined}
                className={`h-[49px] min-w-0 flex flex-col items-center justify-start pt-[3px] pb-[5px] gap-0 px-1 transition-colors duration-150 ${
                  isActive
                    ? `text-[#0f0f0f] ${item.id === 'earn' ? 'font-normal' : 'font-medium'}`
                    : 'text-[#0f0f0f] font-normal'
                }`}
              >
                <Icon active={isActive} className="w-[26px] h-[26px] shrink-0" />
                <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis text-center text-[11.5px] leading-[1.15] tracking-[-0.01em]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
        </>
        )}
      </div>

      {showMonetizationWelcome && activeChannel.mode === 'monetized' && (
        <div className="monetization-welcome-overlay fixed inset-0 z-[100] h-[100dvh] w-screen overflow-hidden bg-[#17121d]">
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
