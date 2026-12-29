import React, { useState, useEffect } from 'react';
import {
  X,
  Link2,
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  Upload,
  RotateCcw,
  Sliders,
  BarChart3,
  DollarSign,
  Film,
  LayoutGrid,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import {
  AnalyticsWidgetId,
  ChannelMode,
  ChannelProfile,
  CurrencyCode,
  DashboardSectionId,
  LayoutConfig,
  VideoItem,
} from '../types/studio';
import {
  formatStudioNumber,
  generateSeriesForTotal,
  scaleSeriesToTotal,
} from '../utils/format';
import { ChannelAvatar, VideoThumbnail } from './MediaThumb';
import { PWAInstallButton } from './PWAInstallButton';

export type CustomizeTabId =
  | 'channel'
  | 'analytics'
  | 'earnings'
  | 'content'
  | 'layout';

interface CustomizationHubProps {
  isOpen: boolean;
  initialTab?: CustomizeTabId;
  editingVideoId?: string | null;
  channels: ChannelProfile[];
  activeChannel: ChannelProfile;
  layout: LayoutConfig;
  theme: 'system' | 'light' | 'dark';
  onThemeChange: (theme: 'system' | 'light' | 'dark') => void;
  onClose: () => void;
  onSelectChannel: (id: string) => void;
  onAddChannel: (channel: ChannelProfile) => void;
  onDeleteChannel: (id: string) => void;
  onUpdateChannel: (updater: (ch: ChannelProfile) => ChannelProfile) => void;
  onUpdateLayout: (updater: (l: LayoutConfig) => LayoutConfig) => void;
  onResetAll: () => void;
}

const DASHBOARD_LABELS: Record<DashboardSectionId, string> = {
  channelAnalytics: 'Channel analytics cards',
  latestContent: 'Latest published content',
  comments: 'Recent comments preview',
};

const ANALYTICS_LABELS: Record<AnalyticsWidgetId, string> = {
  kpiCarousel: 'KPI chart carousel',
  recapBanner: 'Recap banner cards',
  topContent: 'Top content ranking',
  realtime: 'Real-time 48h bar chart',
};

const ACCENT_SWATCHES: LayoutConfig['accentColor'][] = [
  '#3ea6ff',
  '#2ba640',
  '#a78bfa',
  '#f59e0b',
  '#ef4444',
];

export const CustomizationHub: React.FC<CustomizationHubProps> = ({
  isOpen,
  initialTab = 'channel',
  editingVideoId = null,
  channels,
  activeChannel,
  layout,
  theme,
  onThemeChange,
  onClose,
  onSelectChannel,
  onAddChannel,
  onDeleteChannel,
  onUpdateChannel,
  onUpdateLayout,
  onResetAll,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizeTabId>(initialTab);
  const [ytUrl, setYtUrl] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [fetchSuccess, setFetchSuccess] = useState('');

  // Video editor state
  const [selectedVidId, setSelectedVidId] = useState<string>(
    editingVideoId || activeChannel.videos[0]?.id || ''
  );
  const [newCommentAuthor, setNewCommentAuthor] = useState('@newviewer');
  const [newCommentText, setNewCommentText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (editingVideoId) {
        setSelectedVidId(editingVideoId);
      } else if (activeChannel.videos[0]?.id) {
        setSelectedVidId(activeChannel.videos[0].id);
      }
      setFetchError('');
      setFetchSuccess('');
    }
  }, [isOpen, initialTab, editingVideoId, activeChannel.id]);

  if (!isOpen) return null;

  const selectedVideo =
    activeChannel.videos.find((v) => v.id === selectedVidId) ||
    activeChannel.videos[0];

  const handleImageFile = (
    file: File | undefined,
    onLoad: (dataUrl: string) => void
  ) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoad(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFetchYouTube = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytUrl.trim()) return;
    setFetching(true);
    setFetchError('');
    setFetchSuccess('');

    try {
      const sessionToken = localStorage.getItem('studio_license_session_v1');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      const res = await fetch('/api/youtube/fetch', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ url: ytUrl.trim() }),
      });
      const responseText = await res.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          'The YouTube API returned an invalid response. Please try again in a moment.'
        );
      }
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch channel.');
      }
      if (!Array.isArray(data.videos) || data.videos.length === 0) {
        throw new Error(
          'Channel was found, but no videos from this channel could be verified. Please check the channel link and try again.'
        );
      }

      const palettes = [
        'from-sky-600 via-cyan-600 to-blue-700',
        'from-violet-600 via-indigo-600 to-purple-700',
        'from-emerald-600 via-teal-600 to-cyan-700',
        'from-amber-600 via-orange-600 to-rose-700',
      ];

      const importedVideos: VideoItem[] = (data.videos || []).map(
        (v: any, idx: number) => ({
          id: v.id || `yt-${Date.now()}-${idx}`,
          title: v.title || 'Untitled Video',
          thumbnail: v.thumbnail || '',
          thumbnailPalette: palettes[idx % palettes.length],
          publishedLabel: v.publishedLabel || 'Recently',
          publishedDate: v.publishedAt
            ? new Date(v.publishedAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : 'Recently',
          views: Number(v.views) || 0,
          likes: v.likes == null || !Number.isFinite(Number(v.likes))
            ? 0
            : Math.max(0, Number(v.likes)),
          likesUnavailable: v.likes == null || !Number.isFinite(Number(v.likes)),
          comments: Number(v.comments) || 0,
          ranking: idx + 1,
          rankingOutOf: Math.min(10, Math.max(1, data.videos.length)),
          avgPercentageViewed: v.views > 100 ? '72.4%' : '–',
          visibility: 'Public',
          notices: '–',
          isShort: Boolean(v.isShort),
          duration: typeof v.duration === 'string' ? v.duration : '',
          realtimeViews48h: Math.max(0, Math.round((Number(v.views) || 0) * 0.04)),
          typicalRangeMin: Math.round((Number(v.views) || 100) * 0.4),
          typicalRangeMax: Math.round((Number(v.views) || 100) * 1.4),
          subsGained: Math.max(0, Math.round((Number(v.views) || 0) * 0.004)),
        })
      );

      const views28d = Math.max(Number(data.totalChannelViews ?? data.totalRecentViews) || 0, 0);
      const rawWatchHours = Number(data.estimatedWatchHours);
      const watchHours = (() => {
        if (Number.isFinite(rawWatchHours) && rawWatchHours > 0) {
          return Math.round(rawWatchHours * 10) / 10;
        }
        if (views28d <= 0) return 0;
        const recentViews = importedVideos.reduce((sum, v) => sum + Math.max(0, v.views), 0);
        const estSeconds = importedVideos.reduce((sum, v) => {
          const parts = (v.duration || '').split(':').map((p) => Number(p) || 0);
          const durSec =
            parts.length === 3
              ? parts[0] * 3600 + parts[1] * 60 + parts[2]
              : parts.length === 2
              ? parts[0] * 60 + parts[1]
              : 0;
          const avgSec = durSec > 0
            ? Math.min(30.6, durSec * 0.3)
            : v.isShort
            ? 15
            : 30.6;
          return sum + Math.max(0, v.views) * avgSec;
        }, 0);
        const totalSeconds =
          estSeconds > 0 && recentViews > 0
            ? Math.max(estSeconds, (estSeconds / recentViews) * views28d)
            : views28d * 18;
        return Math.max(0.1, Math.round((totalSeconds / 3600) * 10) / 10);
      })();
      const hasSubscriberCount =
        data.subscribers !== null &&
        data.subscribers !== undefined &&
        Number.isFinite(Number(data.subscribers));
      const subsTotal = hasSubscriberCount
        ? Math.max(0, Number(data.subscribers))
        : 0;
      const subs28d = hasSubscriberCount
        ? Math.max(1, Math.round(subsTotal * 0.06))
        : activeChannel.analytics.subscribers28d;
      const likes28d =
        data.totalRecentLikes > 0
          ? data.totalRecentLikes
          : Math.round(views28d * 0.035);
      const realtime48h = importedVideos.reduce(
        (s, v) => s + v.realtimeViews48h,
        0
      );
      const inferredMode: ChannelMode = hasSubscriberCount
        ? subsTotal >= 1000
          ? 'monetized'
          : 'non-monetized'
        : activeChannel.mode;
      const estRevenue = Number(((views28d / 1000) * 0.85).toFixed(2));

      const newChannel: ChannelProfile = {
        ...activeChannel,
        id: `yt-${data.channelId || Date.now()}`,
        youtubeChannelId: data.channelId || '',
        name: data.name || 'YouTube Channel',
        handle: data.handle || '@channel',
        avatar: data.avatar || '',
        avatarAccent: '#3ea6ff',
        subscribers: subsTotal,
        subscribersUnavailable: !hasSubscriberCount,
        totalVideos: Number(data.totalVideos) || importedVideos.length,
        mode: inferredMode,
        fetchedFromUrl: ytUrl.trim(),
        analytics: {
          ...activeChannel.analytics,
          dateRangeLabel: 'Lifetime',
          views28d,
          watchTimeHours28d: watchHours,
          subscribers28d: subs28d,
          engagedViews28d: Math.round(views28d * 0.62),
          likes28d,
          monthlyAudience: Math.round(views28d * 0.48),
          realtimeViews48h: realtime48h,
          viewsSeries: generateSeriesForTotal(views28d, 'spiky'),
          watchTimeSeries: generateSeriesForTotal(watchHours, 'spiky'),
          subscribersSeries: generateSeriesForTotal(subs28d, 'rising'),
          engagedViewsSeries: generateSeriesForTotal(
            Math.round(views28d * 0.62),
            'spiky'
          ),
          likesSeries: generateSeriesForTotal(likes28d, 'spiky'),
          monthlyAudienceSeries: generateSeriesForTotal(
            Math.round(views28d * 0.48),
            'cumulative'
          ),
        },
        earnings: {
          ...activeChannel.earnings,
          estimatedRevenue28d: estRevenue,
          revenueSeries: generateSeriesForTotal(
            Math.max(10, Math.round(estRevenue)),
            'spiky'
          ),
        },
        eligibility: {
          ...activeChannel.eligibility,
          watchHoursQualified: Math.min(4000, watchHours),
          shortsViewsQualified: views28d,
        },
        // Never inherit the previous active channel's videos when an import
        // returns an empty feed. An empty result must remain empty for this channel.
        videos: importedVideos,
        comments:
          importedVideos.length > 0
            ? importedVideos.slice(0, 3).map((v, i) => ({
                id: `imp-c-${i}`,
                author: `@viewer${i + 1}`,
                avatarColor: ['#ec4899', '#3b82f6', '#10b981'][i % 3],
                avatarInitial: ['V', 'A', 'R'][i % 3],
                timeAgo: `${i + 1}d ago`,
                text:
                  v.comments > 0
                    ? `${v.comments} comments on this video`
                    : 'Great upload! Keep going 🔥',
                videoTitle: v.title,
                videoThumbnail: v.thumbnail,
                videoPalette: v.thumbnailPalette,
                likes: Math.min(25, Math.max(1, Math.round(v.likes * 0.05))),
                hearted: i === 0,
                liked: false,
                replies: [],
              }))
            : [],
      };

      onAddChannel(newChannel);
      setYtUrl('');
      setFetchSuccess(
        `Imported "${newChannel.name}" (${formatStudioNumber(
          newChannel.subscribers,
          layout.numberSystem
        )} subs, ${newChannel.totalVideos} videos, ${
          importedVideos.length
        } recent uploads).`
      );
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : 'Could not fetch channel data.'
      );
    } finally {
      setFetching(false);
    }
  };

  const handleAddBlankVideo = () => {
    const newVid: VideoItem = {
      id: `vid-${Date.now()}`,
      title: 'New Custom Short #shorts',
      thumbnail: '',
      thumbnailPalette: 'from-cyan-500 via-blue-600 to-indigo-700',
      publishedLabel: 'First 15 minutes',
      publishedDate: 'Today',
      views: 120,
      likes: 18,
      comments: 3,
      ranking: 1,
      rankingOutOf: Math.min(10, activeChannel.videos.length + 1),
      avgPercentageViewed: '76.0%',
      visibility: 'Public',
      notices: '–',
      isShort: true,
      duration: '0:25',
      realtimeViews48h: 42,
      typicalRangeMin: 50,
      typicalRangeMax: 300,
      subsGained: 4,
    };
    onUpdateChannel((ch) => ({
      ...ch,
      totalVideos: ch.totalVideos + 1,
      videos: [newVid, ...ch.videos],
    }));
    setSelectedVidId(newVid.id);
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  const tabs: { id: CustomizeTabId; label: string; icon: React.ElementType }[] = [
    { id: 'channel', label: 'Channel', icon: Sliders },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'earnings', label: 'Earnings', icon: DollarSign },
    { id: 'content', label: 'Content', icon: Film },
    { id: 'layout', label: 'Layout', icon: LayoutGrid },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs">
      <div className="w-full sm:max-w-lg max-h-[90vh] bg-[#161616] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Grab handle + Header */}
        <div className="px-4 pt-2.5 pb-2 border-b border-white/[0.08] shrink-0">
          <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-white">
                Studio Customization
              </h2>
              <p className="text-[11.5px] text-[#aaaaaa]">
                Edit analytics, import YouTube channels, and customize layout
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close customization"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/[0.06] hover:bg-white/15 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Editor Tabs */}
          <div className="flex items-center gap-1 mt-3 overflow-x-auto no-scrollbar">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                      : 'bg-[#242424] text-[#cccccc] hover:bg-[#2f2f2f]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: CHANNEL MODE + YOUTUBE FETCH + PROFILE */}
          {activeTab === 'channel' && (
            <>
              {/* Monetized vs Non-Monetized Section Switcher */}
              <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.06]">
                <div className="text-[12px] font-semibold text-[#e5e5e5] mb-2">
                  Channel Section Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'non-monetized' as const,
                        title: 'Non-Monetized',
                        desc: 'Eligibility & milestones',
                      },
                      {
                        id: 'monetized' as const,
                        title: 'Monetized',
                        desc: 'Earnings, RPM & payouts',
                      },
                    ] as const
                  ).map((m) => {
                    const selected = activeChannel.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateChannel((ch) => ({
                            ...ch,
                            mode: m.id,
                            monetizationWelcomePending: false,
                            monetizationApplicationStage:
                              m.id === 'monetized' && ch.mode !== 'monetized'
                                ? 'application'
                                : m.id === 'non-monetized'
                                  ? undefined
                                  : ch.monetizationApplicationStage,
                          }))
                        }
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          selected
                            ? m.id === 'monetized'
                              ? 'bg-[#2ba640]/15 border-[#2ba640] text-white'
                              : 'bg-[#3ea6ff]/15 border-[#3ea6ff] text-white'
                            : 'bg-[#161616] border-white/[0.06] text-[#aaaaaa] hover:border-white/20'
                        }`}
                      >
                        <div className="text-[13px] font-bold flex items-center justify-between">
                          {m.title}
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {m.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fetch Any YouTube Channel by Link */}
              <form
                onSubmit={handleFetchYouTube}
                className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2.5"
              >
                <div className="flex items-center gap-2 text-[13px] font-bold text-white">
                  <Link2 className="w-4 h-4 text-[#ff0033]" />
                  Add YouTube Channel by Link
                </div>
                <p className="text-[11.5px] text-[#aaaaaa] leading-snug">
                  Paste any channel URL (e.g. youtube.com/@handle, /channel/UC...,
                  or video link) to fetch logo, subscribers, videos, views, likes
                  &amp; comments automatically.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://youtube.com/@MrBeast"
                    className="flex-1 bg-[#121212] border border-white/10 rounded-lg px-3 py-2 text-[12.5px] text-white placeholder-[#666666] focus:outline-none focus:border-[#3ea6ff]"
                  />
                  <button
                    type="submit"
                    disabled={fetching || !ytUrl.trim()}
                    className="px-3.5 py-2 rounded-lg bg-[#ff0033] hover:bg-[#e6002e] disabled:opacity-50 text-white text-[12.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {fetching ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Fetching
                      </>
                    ) : (
                      'Fetch & Add'
                    )}
                  </button>
                </div>
                {fetchError && (
                  <div className="flex items-start gap-2 text-[11.5px] text-red-400 bg-red-500/10 rounded-lg p-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{fetchError}</span>
                  </div>
                )}
                {fetchSuccess && (
                  <div className="flex items-start gap-2 text-[11.5px] text-emerald-400 bg-emerald-500/10 rounded-lg p-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{fetchSuccess}</span>
                  </div>
                )}
              </form>

              {/* Saved Channels List */}
              <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#e5e5e5]">
                    Saved Channels ({channels.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const fallbackViews =
                        activeChannel.analytics.views28d > 0
                          ? activeChannel.analytics.views28d
                          : 1200;
                      const fallbackWatchHours =
                        activeChannel.analytics.watchTimeHours28d > 0
                          ? activeChannel.analytics.watchTimeHours28d
                          : Math.max(0.1, Math.round(((fallbackViews * 18) / 3600) * 10) / 10);
                      const custom: ChannelProfile = {
                        ...activeChannel,
                        id: `custom-${Date.now()}`,
                        name: `My Channel ${channels.length + 1}`,
                        handle: `@mychannel${channels.length + 1}`,
                        avatar: '',
                        subscribers: 500,
                        analytics: {
                          ...activeChannel.analytics,
                          views28d: fallbackViews,
                          watchTimeHours28d: fallbackWatchHours,
                          watchTimeSeries:
                            activeChannel.analytics.watchTimeHours28d > 0
                              ? activeChannel.analytics.watchTimeSeries
                              : generateSeriesForTotal(fallbackWatchHours, 'spiky'),
                        },
                      };
                      onAddChannel(custom);
                    }}
                    className="text-[11.5px] text-[#3ea6ff] flex items-center gap-1 font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> New blank
                  </button>
                </div>

                <div className="space-y-1.5">
                  {channels.map((ch) => {
                    const isActive = ch.id === activeChannel.id;
                    return (
                      <div
                        key={ch.id}
                        className={`flex items-center gap-2.5 p-2 rounded-lg border transition-colors ${
                          isActive
                            ? 'bg-[#2a2a2a] border-[#3ea6ff]/50'
                            : 'bg-[#161616] border-transparent hover:bg-[#222222]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectChannel(ch.id)}
                          className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                        >
                          <ChannelAvatar
                            src={ch.avatar}
                            name={ch.name}
                            accent={ch.avatarAccent}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold text-white truncate">
                              {ch.name}
                            </div>
                            <div className="text-[11px] text-[#aaaaaa] tabular-nums truncate">
                              {formatStudioNumber(
                                ch.subscribers,
                                layout.numberSystem
                              )}{' '}
                              subs ·{' '}
                              {ch.mode === 'monetized'
                                ? 'Monetized'
                                : 'Non-Monetized'}
                            </div>
                          </div>
                        </button>
                        {channels.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteChannel(ch.id)}
                            aria-label={`Remove ${ch.name}`}
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[#888888] hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Edit Active Channel Profile */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div className="text-[12.5px] font-bold text-white">
                  Edit Active Channel Details
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Channel Name
                    </label>
                    <input
                      type="text"
                      value={activeChannel.name}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          name: e.target.value,
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white focus:outline-none focus:border-[#3ea6ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Handle
                    </label>
                    <input
                      type="text"
                      value={activeChannel.handle}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          handle: e.target.value,
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white focus:outline-none focus:border-[#3ea6ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Total Subscribers
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.subscribers}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          subscribers: Math.max(0, Number(e.target.value) || 0),
                          subscribersUnavailable: false,
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums focus:outline-none focus:border-[#3ea6ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Total Videos
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.totalVideos}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          totalVideos: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums focus:outline-none focus:border-[#3ea6ff]"
                    />
                  </div>
                </div>

                {/* Upload Channel Logo */}
                <div className="flex items-center gap-3 pt-1">
                  <ChannelAvatar
                    src={activeChannel.avatar}
                    name={activeChannel.name}
                    accent={activeChannel.avatarAccent}
                    size="md"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-[12px] font-medium text-white cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFile(e.target.files?.[0], (url) =>
                            onUpdateChannel((ch) => ({ ...ch, avatar: url }))
                          )
                        }
                      />
                    </label>
                    <input
                      type="text"
                      value={
                        activeChannel.avatar.startsWith('data:')
                          ? ''
                          : activeChannel.avatar
                      }
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          avatar: e.target.value,
                        }))
                      }
                      placeholder="Or paste image URL..."
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1 text-[11.5px] text-white placeholder-[#666666]"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: ANALYTICS EDITOR */}
          {activeTab === 'analytics' && (
            <>
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div className="text-[12.5px] font-bold text-white">
                  Core Analytics Numbers (Live Chart Sync)
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Views (28 days)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.analytics.views28d}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            views28d: val,
                            viewsSeries: scaleSeriesToTotal(
                              ch.analytics.viewsSeries,
                              val
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Watch time (hours)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.analytics.watchTimeHours28d}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            watchTimeHours28d: val,
                            watchTimeSeries: scaleSeriesToTotal(
                              ch.analytics.watchTimeSeries,
                              val
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Subscribers gained (28d)
                    </label>
                    <input
                      type="number"
                      value={activeChannel.analytics.subscribers28d}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            subscribers28d: val,
                            subscribersSeries: scaleSeriesToTotal(
                              ch.analytics.subscribersSeries,
                              Math.max(1, Math.abs(val))
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Real-time views (48h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.analytics.realtimeViews48h}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            realtimeViews48h: val,
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Monthly audience
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.analytics.monthlyAudience}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            monthlyAudience: val,
                            monthlyAudienceSeries: generateSeriesForTotal(
                              val,
                              'cumulative'
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Likes (28 days)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.analytics.likes28d}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            likes28d: val,
                            likesSeries: scaleSeriesToTotal(
                              ch.analytics.likesSeries,
                              val
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                </div>

                {/* Curve Shape Presets */}
                <div className="pt-1">
                  <div className="text-[11px] text-[#aaaaaa] mb-1.5">
                    Graph Curve Pattern
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['spiky', 'rising', 'steady'] as const).map((pat) => (
                      <button
                        key={pat}
                        type="button"
                        onClick={() =>
                          onUpdateChannel((ch) => ({
                            ...ch,
                            analytics: {
                              ...ch.analytics,
                              viewsSeries: generateSeriesForTotal(
                                ch.analytics.views28d,
                                pat
                              ),
                              watchTimeSeries: generateSeriesForTotal(
                                ch.analytics.watchTimeHours28d,
                                pat
                              ),
                            },
                          }))
                        }
                        className="py-1.5 rounded-lg bg-[#272727] hover:bg-[#353535] text-[12px] font-medium text-white capitalize"
                      >
                        {pat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stayed vs Swiped Slider */}
                <div className="pt-1">
                  <div className="flex justify-between text-[11.5px] mb-1">
                    <span className="text-[#aaaaaa]">
                      Stayed to watch: {activeChannel.analytics.stayedToWatchPct.toFixed(1)}%
                    </span>
                    <span className="text-[#aaaaaa]">
                      Swiped away: {activeChannel.analytics.swipedAwayPct.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={0.5}
                    value={activeChannel.analytics.stayedToWatchPct}
                    onChange={(e) => {
                      const stayed = Number(e.target.value);
                      onUpdateChannel((ch) => ({
                        ...ch,
                        analytics: {
                          ...ch.analytics,
                          stayedToWatchPct: stayed,
                          swipedAwayPct: Number((100 - stayed).toFixed(1)),
                        },
                      }));
                    }}
                    className="w-full accent-[#a78bfa]"
                  />
                </div>
              </div>

              {/* Date labels & Eligibility */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2.5">
                <div className="text-[12.5px] font-bold text-white">
                  Date Labels &amp; Earn Eligibility
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10.5px] text-[#aaaaaa] mb-1">
                      Period label
                    </label>
                    <input
                      type="text"
                      value={activeChannel.analytics.dateRangeLabel}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            dateRangeLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-[#aaaaaa] mb-1">
                      Start date
                    </label>
                    <input
                      type="text"
                      value={activeChannel.analytics.chartStartLabel}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            chartStartLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-[#aaaaaa] mb-1">
                      End date
                    </label>
                    <input
                      type="text"
                      value={activeChannel.analytics.chartEndLabel}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          analytics: {
                            ...ch.analytics,
                            chartEndLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Qualified watch hours
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.eligibility.watchHoursQualified}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          eligibility: {
                            ...ch.eligibility,
                            watchHoursQualified: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Qualified Shorts views
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={activeChannel.eligibility.shortsViewsQualified}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          eligibility: {
                            ...ch.eligibility,
                            shortsViewsQualified: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: EARNINGS EDITOR (MONETIZED SECTION) */}
          {activeTab === 'earnings' && (
            <>
              {activeChannel.mode !== 'monetized' && (
                <div className="bg-[#2ba640]/10 border border-[#2ba640]/30 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="text-[12px] text-[#d4f5da]">
                    Currently in Non-Monetized mode. Enable Monetized mode to
                    display these earnings across Dashboard, Analytics &amp; Earn.
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateChannel((ch) => ({
                        ...ch,
                        mode: 'monetized',
                        monetizationWelcomePending: false,
                        monetizationApplicationStage: 'application',
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#2ba640] text-white text-[12px] font-semibold whitespace-nowrap shrink-0"
                  >
                    Enable
                  </button>
                </div>
              )}

              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2.5">
                <div className="text-[12.5px] font-bold text-white">Monetization Review (Demo Control)</div>
                <p className="text-[11.5px] leading-relaxed text-[#aaaaaa]">Use this editor-only control to simulate the review result. It will not appear on the public-facing Earn screen and does not submit anything to YouTube.</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-[#e5e5e5]">Current stage</span>
                  <span className="rounded-md bg-[#242424] px-2 py-1 text-[11px] font-semibold text-[#cccccc]">{activeChannel.monetizationApplicationStage || 'Not started'}</span>
                </div>
                <button
                  type="button"
                  disabled={activeChannel.monetizationApplicationStage !== 'review'}
                  onClick={() => onUpdateChannel((ch) => ({
                    ...ch,
                    monetizationApplicationStage: 'approved',
                    monetizationWelcomePending: true,
                  }))}
                  className="w-full rounded-lg bg-[#2ba640] py-2.5 text-[12px] font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Complete demo review
                </button>
              </div>

              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-white">
                    Monetized Earnings Settings
                  </span>
                  <div className="flex gap-1">
                    {(['USD', 'INR', 'EUR'] as CurrencyCode[]).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() =>
                          onUpdateChannel((ch) => ({
                            ...ch,
                            earnings: { ...ch.earnings, currency: cur },
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          activeChannel.earnings.currency === cur
                            ? 'bg-[#2ba640] text-white'
                            : 'bg-[#2a2a2a] text-[#aaaaaa]'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Estimated revenue (28d)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={activeChannel.earnings.estimatedRevenue28d}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            estimatedRevenue28d: val,
                            revenueSeries: scaleSeriesToTotal(
                              ch.earnings.revenueSeries,
                              Math.max(1, val)
                            ),
                          },
                        }));
                      }}
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      RPM
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={activeChannel.earnings.rpm}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            rpm: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Playback CPM
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={activeChannel.earnings.playbackCpm}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            playbackCpm: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Payment status label
                    </label>
                    <input
                      type="text"
                      value={
                        activeChannel.earnings.paymentStatusLabel ??
                        'Your payment was sent'
                      }
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            paymentStatusLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Payment sent amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={activeChannel.earnings.paymentSentAmount ?? 0}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            paymentSentAmount: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Earn month label
                    </label>
                    <input
                      type="text"
                      value={
                        activeChannel.earnings.currentMonthLabel ??
                        'November earnings'
                      }
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            currentMonthLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Earn month amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={
                        activeChannel.earnings.currentMonthEarnings ?? 738.04
                      }
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            currentMonthEarnings: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Payment minimum
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={activeChannel.earnings.paymentThreshold}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            paymentThreshold: Math.max(
                              1,
                              Number(e.target.value) || 100
                            ),
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#aaaaaa] mb-1">
                      Next payout date
                    </label>
                    <input
                      type="text"
                      value={activeChannel.earnings.nextPayoutDate}
                      onChange={(e) =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            nextPayoutDate: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white"
                    />
                  </div>
                </div>

                {/* Revenue Sources Breakdown (Watch Page ads, Shorts Feed ads, Supers) */}
                <div className="pt-2 border-t border-white/[0.06] space-y-2">
                  <div className="text-[11.5px] font-semibold text-[#e5e5e5]">
                    Revenue Streams (Filter Chips)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {activeChannel.earnings.sources.map((src, idx) => (
                      <div key={src.label}>
                        <label className="block text-[10.5px] text-[#aaaaaa] mb-0.5 truncate">
                          {src.label}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={src.amount}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            onUpdateChannel((ch) => {
                              const nextSources = ch.earnings.sources.map(
                                (s, i) => (i === idx ? { ...s, amount: val } : s)
                              );
                              const total =
                                nextSources.reduce((a, b) => a + b.amount, 0) ||
                                1;
                              const withPct = nextSources.map((s) => ({
                                ...s,
                                percent: Number(
                                  ((s.amount / total) * 100).toFixed(1)
                                ),
                              }));
                              return {
                                ...ch,
                                earnings: {
                                  ...ch.earnings,
                                  sources: withPct,
                                },
                              };
                            });
                          }}
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1 text-[12px] text-white tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Monthly History Editor (Label + Amount) */}
                <div className="pt-2 border-t border-white/[0.06] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-[11.5px] font-semibold text-[#e5e5e5]">
                      How much you&apos;re earning (Last 6 months)
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateChannel((ch) => ({
                          ...ch,
                          earnings: {
                            ...ch.earnings,
                            currency: 'USD',
                            estimatedRevenue28d: 395.03,
                            revenueSeries: [
                              0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
                              156, 82, 34, 18, 25, 94, 48, 19, 10, 6, 3.03,
                            ],
                            monthlyHistory: [
                              { month: 'December (ongoing)', amount: 2.62 },
                              { month: 'November', amount: 392.41 },
                              { month: 'October', amount: 0 },
                              { month: 'September', amount: 0 },
                              { month: 'August', amount: 0 },
                              { month: 'July', amount: 0 },
                            ],
                          },
                        }))
                      }
                      className="text-[11px] text-[#26a69a] hover:underline font-medium"
                    >
                      Reset to $395.03 preset
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeChannel.earnings.monthlyHistory.map((m, idx) => (
                      <div key={idx} className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={m.month}
                          onChange={(e) => {
                            const label = e.target.value;
                            onUpdateChannel((ch) => {
                              const hist = [...ch.earnings.monthlyHistory];
                              hist[idx] = { ...hist[idx], month: label };
                              return {
                                ...ch,
                                earnings: {
                                  ...ch.earnings,
                                  monthlyHistory: hist,
                                },
                              };
                            });
                          }}
                          className="col-span-2 bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          value={m.amount}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            onUpdateChannel((ch) => {
                              const hist = [...ch.earnings.monthlyHistory];
                              hist[idx] = { ...hist[idx], amount: val };
                              return {
                                ...ch,
                                earnings: {
                                  ...ch.earnings,
                                  monthlyHistory: hist,
                                },
                              };
                            });
                          }}
                          className="bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 4: CONTENT & COMMENTS EDITOR */}
          {activeTab === 'content' && (
            <>
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-white">
                    Videos &amp; Shorts ({activeChannel.videos.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleAddBlankVideo}
                    className="px-2.5 py-1 rounded-lg bg-[#3ea6ff] text-[#0f0f0f] text-[11.5px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Video
                  </button>
                </div>

                {/* Horizontal selector */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {activeChannel.videos.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVidId(v.id)}
                      className={`flex items-center gap-2 p-1.5 rounded-lg border shrink-0 max-w-[180px] ${
                        selectedVideo?.id === v.id
                          ? 'bg-[#2b2b2b] border-[#3ea6ff]'
                          : 'bg-[#151515] border-white/[0.06]'
                      }`}
                    >
                      <VideoThumbnail
                        src={v.thumbnail}
                        title={v.title}
                        palette={v.thumbnailPalette}
                        size="xs"
                        className="!w-8 !h-8"
                      />
                      <span className="text-[11.5px] text-white truncate">
                        {v.title}
                      </span>
                    </button>
                  ))}
                </div>

                {selectedVideo && (
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                    <div>
                      <label className="block text-[11px] text-[#aaaaaa] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={selectedVideo.title}
                        onChange={(e) =>
                          onUpdateChannel((ch) => ({
                            ...ch,
                            videos: ch.videos.map((v) =>
                              v.id === selectedVideo.id
                                ? { ...v, title: e.target.value }
                                : v
                            ),
                          }))
                        }
                        className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12.5px] text-white"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Views
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={selectedVideo.views}
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? {
                                      ...v,
                                      views: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Likes
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={selectedVideo.likes}
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? {
                                      ...v,
                                      likes: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                      likesUnavailable: false,
                                    }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Comments
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={selectedVideo.comments}
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? {
                                      ...v,
                                      comments: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Published age
                        </label>
                        <input
                          type="text"
                          value={selectedVideo.publishedLabel}
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? { ...v, publishedLabel: e.target.value }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Ranking (of 10)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={selectedVideo.ranking}
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? {
                                      ...v,
                                      ranking: Math.max(
                                        1,
                                        Math.min(10, Number(e.target.value) || 1)
                                      ),
                                    }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[10.5px] text-[#888888] mb-1.5">
                        Quick time presets
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: '1h', value: 'First 1 hour' },
                          { label: '2h', value: 'First 2 hours' },
                          { label: '3h', value: 'First 3 hours' },
                          { label: '4h', value: 'First 4 hours' },
                          { label: '6h', value: 'First 6 hours' },
                          { label: '7h', value: 'First 7 hours' },
                          { label: '8h', value: 'First 8 hours' },
                          { label: '9h', value: 'First 9 hours' },
                          { label: '12h', value: 'First 12 hours' },
                          { label: '18h', value: 'First 18 hours' },
                          { label: '1d', value: 'First 1 day' },
                          { label: '2d', value: 'First 2 days' },
                          { label: '5d', value: '5 days ago' },
                        ].map((preset) => {
                          const active =
                            selectedVideo.publishedLabel.trim().toLowerCase() ===
                            preset.value.toLowerCase();
                          return (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() =>
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? { ...v, publishedLabel: preset.value }
                                      : v
                                  ),
                                }))
                              }
                              className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                active
                                  ? 'bg-[#3ea6ff] text-[#0f0f0f] border-[#3ea6ff]'
                                  : 'bg-[#121212] text-[#cccccc] border-white/10 hover:bg-[#232323]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Video Overview Analytics Editor */}
                    <div className="pt-2.5 mt-2 border-t border-white/[0.08] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-bold text-[#e5e5e5]">
                          Video Overview Analytics
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? {
                                      ...v,
                                      views: 14600,
                                      subsGained: 7,
                                      typicalRangeMin: 200,
                                      typicalRangeMax: 800,
                                      overviewHeadline:
                                        'Wow! Your work has paid off. This Short is getting noticed.',
                                      viewsDeltaLabel: '13.8K more than usual',
                                      overviewAgeLabel: '8 days',
                                      viewsGrowthPattern: 'viral-spike',
                                      duration: '0:18',
                                      avgViewDuration: '0:15',
                                      avgPercentageViewed: '83.1%',
                                      retentionCurve: [
                                        138, 136, 128, 121, 115, 108, 98, 84,
                                        76, 71, 67, 64, 61, 59, 57, 56, 48, 48,
                                      ],
                                      realtimeViews48h: 8,
                                      realtimeTrafficSources: [
                                        { label: 'Shorts feed', views: 8 },
                                        { label: 'Playlists', views: 0 },
                                      ],
                                      estimatedRevenue: 18.42,
                                      videoRpm: 1.26,
                                      videoCpm: 3.15,
                                    }
                                  : v
                              ),
                            }))
                          }
                          className="text-[11px] text-[#19b5e6] hover:underline font-medium"
                        >
                          Viral 14.6K preset
                        </button>
                      </div>

                      {/* Monetized Video Revenue Editor */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#2ba640] mb-1">
                            Video revenue
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            value={selectedVideo.estimatedRevenue ?? ''}
                            placeholder="Auto"
                            onChange={(e) => {
                              const raw = e.target.value;
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        estimatedRevenue:
                                          raw === ''
                                            ? undefined
                                            : Math.max(0, Number(raw) || 0),
                                      }
                                    : v
                                ),
                              }));
                            }}
                            className="w-full bg-[#121212] border border-[#2ba640]/30 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Video RPM
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            value={selectedVideo.videoRpm ?? ''}
                            placeholder="Auto"
                            onChange={(e) => {
                              const raw = e.target.value;
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        videoRpm:
                                          raw === ''
                                            ? undefined
                                            : Math.max(0, Number(raw) || 0),
                                      }
                                    : v
                                ),
                              }));
                            }}
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Playback CPM
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            value={selectedVideo.videoCpm ?? ''}
                            placeholder="Auto"
                            onChange={(e) => {
                              const raw = e.target.value;
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        videoCpm:
                                          raw === ''
                                            ? undefined
                                            : Math.max(0, Number(raw) || 0),
                                      }
                                    : v
                                ),
                              }));
                            }}
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Overview Headline
                        </label>
                        <input
                          type="text"
                          value={selectedVideo.overviewHeadline ?? ''}
                          placeholder="Wow! Your work has paid off. This Short is getting noticed."
                          onChange={(e) =>
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? { ...v, overviewHeadline: e.target.value }
                                  : v
                              ),
                            }))
                          }
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Views comparison text
                          </label>
                          <input
                            type="text"
                            value={selectedVideo.viewsDeltaLabel ?? ''}
                            placeholder="13.8K more than usual"
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? { ...v, viewsDeltaLabel: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Graph X-axis age
                          </label>
                          <input
                            type="text"
                            value={selectedVideo.overviewAgeLabel ?? ''}
                            placeholder="8 days"
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? { ...v, overviewAgeLabel: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Subscribers (+)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={selectedVideo.subsGained}
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        subsGained: Math.max(
                                          0,
                                          Number(e.target.value) || 0
                                        ),
                                      }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Typical min
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={selectedVideo.typicalRangeMin}
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        typicalRangeMin: Math.max(
                                          0,
                                          Number(e.target.value) || 0
                                        ),
                                      }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Typical max
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={selectedVideo.typicalRangeMax}
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        typicalRangeMax: Math.max(
                                          0,
                                          Number(e.target.value) || 0
                                        ),
                                      }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Views Graph Pattern
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 'viral-spike', label: 'Viral Spike' },
                              { id: 'steady', label: 'Steady' },
                              { id: 'late-surge', label: 'Late Surge' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? { ...v, viewsGrowthPattern: opt.id }
                                      : v
                                  ),
                                }))
                              }
                              className={`py-1.5 rounded-lg text-[11.5px] font-medium ${
                                (selectedVideo.viewsGrowthPattern ||
                                  'viral-spike') === opt.id
                                  ? 'bg-[#19b5e6] text-[#0f0f0f] font-semibold'
                                  : 'bg-[#272727] text-[#cccccc]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Audience Retention Inputs */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Avg duration
                          </label>
                          <input
                            type="text"
                            value={selectedVideo.avgViewDuration ?? ''}
                            placeholder="0:15"
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? { ...v, avgViewDuration: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Avg % viewed
                          </label>
                          <input
                            type="text"
                            value={selectedVideo.avgPercentageViewed}
                            placeholder="83.1%"
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        avgPercentageViewed: e.target.value,
                                      }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#aaaaaa] mb-1">
                            Video length
                          </label>
                          <input
                            type="text"
                            value={selectedVideo.duration}
                            placeholder="0:18"
                            onChange={(e) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? { ...v, duration: e.target.value }
                                    : v
                                ),
                              }))
                            }
                            className="w-full bg-[#121212] border border-white/10 rounded-lg px-2 py-1.5 text-[12px] text-white tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Retention Curve Shape
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              {
                                label: 'Shorts Loop',
                                curve: [
                                  138, 136, 128, 121, 115, 108, 98, 84, 76, 71,
                                  67, 64, 61, 59, 57, 56, 48, 48,
                                ],
                              },
                              {
                                label: 'High Hold',
                                curve: [
                                  100, 96, 91, 88, 84, 82, 79, 76, 74, 72, 70,
                                  68, 66, 65, 63, 62, 58, 55,
                                ],
                              },
                              {
                                label: 'Fast Drop',
                                curve: [
                                  100, 82, 68, 56, 48, 43, 39, 36, 33, 31, 29,
                                  28, 26, 25, 24, 23, 21, 19,
                                ],
                              },
                            ] as const
                          ).map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? {
                                          ...v,
                                          retentionCurve: [...preset.curve],
                                        }
                                      : v
                                  ),
                                }))
                              }
                              className="py-1.5 rounded-lg bg-[#272727] hover:bg-[#353535] text-[11.5px] font-medium text-[#f1f1f1]"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Real-time 48h Views & Top Traffic Sources */}
                      <div>
                        <label className="block text-[11px] text-[#aaaaaa] mb-1">
                          Real-time views (48 hours)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={selectedVideo.realtimeViews48h}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.map((v) =>
                                v.id === selectedVideo.id
                                  ? { ...v, realtimeViews48h: val }
                                  : v
                              ),
                            }));
                          }}
                          className="w-full bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white tabular-nums"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-[#aaaaaa]">
                            Real-time Top Traffic Sources
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const current =
                                selectedVideo.realtimeTrafficSources &&
                                selectedVideo.realtimeTrafficSources.length > 0
                                  ? selectedVideo.realtimeTrafficSources
                                  : [
                                      {
                                        label: selectedVideo.isShort
                                          ? 'Shorts feed'
                                          : 'Browse features',
                                        views: selectedVideo.realtimeViews48h,
                                      },
                                      { label: 'Playlists', views: 0 },
                                    ];
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? {
                                        ...v,
                                        realtimeTrafficSources: [
                                          ...current,
                                          { label: 'Channel pages', views: 0 },
                                        ],
                                      }
                                    : v
                                ),
                              }));
                            }}
                            className="text-[11px] text-[#3ea6ff] hover:underline font-medium"
                          >
                            + Add source
                          </button>
                        </div>
                        {(selectedVideo.realtimeTrafficSources &&
                        selectedVideo.realtimeTrafficSources.length > 0
                          ? selectedVideo.realtimeTrafficSources
                          : [
                              {
                                label: selectedVideo.isShort
                                  ? 'Shorts feed'
                                  : 'Browse features',
                                views: selectedVideo.realtimeViews48h,
                              },
                              { label: 'Playlists', views: 0 },
                            ]
                        ).map((src, sIdx, arr) => (
                          <div key={sIdx} className="grid grid-cols-12 gap-1.5">
                            <input
                              type="text"
                              value={src.label}
                              onChange={(e) => {
                                const next = arr.map((item, i) =>
                                  i === sIdx
                                    ? { ...item, label: e.target.value }
                                    : item
                                );
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? { ...v, realtimeTrafficSources: next }
                                      : v
                                  ),
                                }));
                              }}
                              className="col-span-7 bg-[#121212] border border-white/10 rounded-lg px-2 py-1 text-[12px] text-white"
                            />
                            <input
                              type="number"
                              min={0}
                              value={src.views}
                              onChange={(e) => {
                                const val = Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                );
                                const next = arr.map((item, i) =>
                                  i === sIdx ? { ...item, views: val } : item
                                );
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? { ...v, realtimeTrafficSources: next }
                                      : v
                                  ),
                                }));
                              }}
                              className="col-span-4 bg-[#121212] border border-white/10 rounded-lg px-2 py-1 text-[12px] text-white tabular-nums"
                            />
                            <button
                              type="button"
                              aria-label="Remove source"
                              disabled={arr.length <= 1}
                              onClick={() => {
                                const next = arr.filter((_, i) => i !== sIdx);
                                onUpdateChannel((ch) => ({
                                  ...ch,
                                  videos: ch.videos.map((v) =>
                                    v.id === selectedVideo.id
                                      ? { ...v, realtimeTrafficSources: next }
                                      : v
                                  ),
                                }));
                              }}
                              className="col-span-1 flex items-center justify-center text-[#888888] hover:text-red-400 disabled:opacity-30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-[12px] font-medium text-white cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        Upload Thumbnail
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageFile(e.target.files?.[0], (url) =>
                              onUpdateChannel((ch) => ({
                                ...ch,
                                videos: ch.videos.map((v) =>
                                  v.id === selectedVideo.id
                                    ? { ...v, thumbnail: url }
                                    : v
                                ),
                              }))
                            )
                          }
                        />
                      </label>
                      {activeChannel.videos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextId =
                              activeChannel.videos.find(
                                (v) => v.id !== selectedVideo.id
                              )?.id || '';
                            onUpdateChannel((ch) => ({
                              ...ch,
                              videos: ch.videos.filter(
                                (v) => v.id !== selectedVideo.id
                              ),
                            }));
                            setSelectedVidId(nextId);
                          }}
                          className="text-[12px] text-red-400 hover:underline flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove video
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Add Comment */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2.5">
                <div className="text-[12.5px] font-bold text-white">
                  Add Custom Comment
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newCommentAuthor}
                    onChange={(e) => setNewCommentAuthor(e.target.value)}
                    placeholder="@handle"
                    className="bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                  />
                  <input
                    type="text"
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Comment message..."
                    className="col-span-2 bg-[#121212] border border-white/10 rounded-lg px-2.5 py-1.5 text-[12px] text-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={!newCommentText.trim()}
                  onClick={() => {
                    if (!newCommentText.trim()) return;
                    const firstVid = activeChannel.videos[0];
                    onUpdateChannel((ch) => ({
                      ...ch,
                      comments: [
                        {
                          id: `c-${Date.now()}`,
                          author: newCommentAuthor.trim() || '@viewer',
                          avatarColor: '#3ea6ff',
                          avatarInitial: (
                            newCommentAuthor.replace(/^@/, '')[0] || 'V'
                          ).toUpperCase(),
                          timeAgo: 'Just now',
                          text: newCommentText.trim(),
                          videoTitle: firstVid?.title || 'Latest Video',
                          videoThumbnail: firstVid?.thumbnail || '',
                          videoPalette: firstVid?.thumbnailPalette,
                          likes: 1,
                          hearted: false,
                          liked: false,
                          replies: [],
                        },
                        ...ch.comments,
                      ],
                    }));
                    setNewCommentText('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#363636] disabled:opacity-40 text-[12px] font-semibold text-white"
                >
                  Add to Community
                </button>
              </div>
            </>
          )}

          {/* TAB 5: LAYOUT & DASHBOARD CUSTOMIZATION */}
          {activeTab === 'layout' && (
            <>
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div>
                  <div className="text-[12.5px] font-bold text-white">App theme</div>
                  <p className="text-[11px] text-[#aaaaaa] mt-1">Choose the look for the whole app</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'system', label: 'System', Icon: Monitor, note: 'Phone setting' },
                    { id: 'light', label: 'Light', Icon: Sun, note: 'White theme' },
                    { id: 'dark', label: 'Dark', Icon: Moon, note: 'Dark theme' },
                  ] as const).map(({ id, label, Icon, note }) => {
                    const selected = theme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onThemeChange(id)}
                        className={`rounded-xl border p-3 text-left transition-colors ${selected ? 'border-[#3ea6ff] bg-[#3ea6ff]/10' : 'border-white/10 bg-[#151515] hover:bg-[#242424]'}`}
                      >
                        <Icon className={`w-5 h-5 mb-2 ${selected ? 'text-[#3ea6ff]' : 'text-[#aaaaaa]'}`} />
                        <div className="text-[12px] font-semibold text-white">{label}</div>
                        <div className="text-[10px] text-[#aaaaaa] mt-0.5">{note}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <PWAInstallButton />

              {/* Density, Number Format, Chart Style */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-3">
                <div className="text-[12.5px] font-bold text-white">
                  Display &amp; Visualization Style
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[11px] text-[#aaaaaa] mb-1">
                      UI Density
                    </div>
                    <div className="grid grid-cols-2 gap-1 bg-[#141414] p-1 rounded-lg">
                      {(['compact', 'comfortable'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() =>
                            onUpdateLayout((l) => ({ ...l, density: d }))
                          }
                          className={`py-1 rounded-md text-[11.5px] font-semibold capitalize ${
                            layout.density === d
                              ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                              : 'text-[#aaaaaa]'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#aaaaaa] mb-1">
                      Number Format
                    </div>
                    <div className="grid grid-cols-2 gap-1 bg-[#141414] p-1 rounded-lg">
                      {(
                        [
                          { id: 'indian', label: 'Lakh / K' },
                          { id: 'international', label: 'K / M' },
                        ] as const
                      ).map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() =>
                            onUpdateLayout((l) => ({
                              ...l,
                              numberSystem: fmt.id,
                            }))
                          }
                          className={`py-1 rounded-md text-[11.5px] font-semibold ${
                            layout.numberSystem === fmt.id
                              ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                              : 'text-[#aaaaaa]'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-[11px] text-[#aaaaaa] mb-1">
                      Chart Style
                    </div>
                    <div className="grid grid-cols-2 gap-1 bg-[#141414] p-1 rounded-lg">
                      {(['line', 'area'] as const).map((cs) => (
                        <button
                          key={cs}
                          type="button"
                          onClick={() =>
                            onUpdateLayout((l) => ({ ...l, chartStyle: cs }))
                          }
                          className={`py-1 rounded-md text-[11.5px] font-semibold capitalize ${
                            layout.chartStyle === cs
                              ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                              : 'text-[#aaaaaa]'
                          }`}
                        >
                          {cs}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#aaaaaa] mb-1">
                      Chart Color
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {ACCENT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() =>
                            onUpdateLayout((l) => ({
                              ...l,
                              accentColor: swatch,
                            }))
                          }
                          aria-label={`Color ${swatch}`}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            layout.accentColor === swatch
                              ? 'border-white scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Extra toggles */}
                <div className="space-y-2 pt-1 border-t border-white/[0.06] text-[12.5px]">
                  {[
                    {
                      label: 'Show chart grid lines',
                      checked: layout.chartGridLines,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          chartGridLines: !l.chartGridLines,
                        })),
                    },
                    {
                      label: 'Show Subscribers card on Dashboard',
                      checked: layout.showDashboardSubsCard,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          showDashboardSubsCard: !l.showDashboardSubsCard,
                        })),
                    },
                    {
                      label: 'Show Revenue card on Dashboard (Monetized)',
                      checked: layout.showDashboardRevenueCard,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          showDashboardRevenueCard: !l.showDashboardRevenueCard,
                        })),
                    },
                    {
                      label: 'Show Viewer Activity Heatmap',
                      checked: layout.showAudienceHeatmap,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          showAudienceHeatmap: !l.showAudienceHeatmap,
                        })),
                    },
                    {
                      label: 'Show Audience Demographics cards',
                      checked: layout.showDemographics,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          showDemographics: !l.showDemographics,
                        })),
                    },
                    {
                      label: 'Compact Mobile Frame preview on Desktop',
                      checked: layout.mobileFrameOnDesktop,
                      toggle: () =>
                        onUpdateLayout((l) => ({
                          ...l,
                          mobileFrameOnDesktop: !l.mobileFrameOnDesktop,
                        })),
                    },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-[#e5e5e5]">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={item.toggle}
                        className="w-4 h-4 accent-[#3ea6ff] rounded"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Reorder Dashboard Sections */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2">
                <div className="text-[12.5px] font-bold text-white">
                  Dashboard Sections Order &amp; Visibility
                </div>
                {layout.dashboardOrder.map((secId, idx) => (
                  <div
                    key={secId}
                    className="flex items-center justify-between bg-[#151515] rounded-lg px-2.5 py-2"
                  >
                    <label className="flex items-center gap-2 text-[12.5px] text-[#e5e5e5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.visibleDashboardSections[secId]}
                        onChange={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            visibleDashboardSections: {
                              ...l.visibleDashboardSections,
                              [secId]: !l.visibleDashboardSections[secId],
                            },
                          }))
                        }
                        className="w-4 h-4 accent-[#3ea6ff]"
                      />
                      {DASHBOARD_LABELS[secId]}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            dashboardOrder: moveItem(l.dashboardOrder, idx, -1),
                          }))
                        }
                        className="w-7 h-7 rounded flex items-center justify-center bg-[#252525] disabled:opacity-30 text-white"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layout.dashboardOrder.length - 1}
                        onClick={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            dashboardOrder: moveItem(l.dashboardOrder, idx, 1),
                          }))
                        }
                        className="w-7 h-7 rounded flex items-center justify-center bg-[#252525] disabled:opacity-30 text-white"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reorder Analytics Widgets */}
              <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] space-y-2">
                <div className="text-[12.5px] font-bold text-white">
                  Analytics Overview Widgets Order
                </div>
                {layout.analyticsOrder.map((wId, idx) => (
                  <div
                    key={wId}
                    className="flex items-center justify-between bg-[#151515] rounded-lg px-2.5 py-2"
                  >
                    <label className="flex items-center gap-2 text-[12.5px] text-[#e5e5e5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layout.visibleAnalyticsWidgets[wId]}
                        onChange={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            visibleAnalyticsWidgets: {
                              ...l.visibleAnalyticsWidgets,
                              [wId]: !l.visibleAnalyticsWidgets[wId],
                            },
                          }))
                        }
                        className="w-4 h-4 accent-[#3ea6ff]"
                      />
                      {ANALYTICS_LABELS[wId]}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            analyticsOrder: moveItem(l.analyticsOrder, idx, -1),
                          }))
                        }
                        className="w-7 h-7 rounded flex items-center justify-center bg-[#252525] disabled:opacity-30 text-white"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layout.analyticsOrder.length - 1}
                        onClick={() =>
                          onUpdateLayout((l) => ({
                            ...l,
                            analyticsOrder: moveItem(l.analyticsOrder, idx, 1),
                          }))
                        }
                        className="w-7 h-7 rounded flex items-center justify-center bg-[#252525] disabled:opacity-30 text-white"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onResetAll}
                className="w-full py-2.5 rounded-xl bg-[#272727] hover:bg-red-500/20 hover:text-red-300 text-[12.5px] font-semibold text-[#cccccc] flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All Data &amp; Layout to Default
              </button>
            </>
          )}
        </div>

        {/* Sticky Done Footer */}
        <div className="p-3 border-t border-white/[0.08] bg-[#161616] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#f1f1f1] hover:bg-white text-[#0f0f0f] text-[13.5px] font-bold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
