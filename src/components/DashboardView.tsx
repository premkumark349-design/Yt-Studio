import React, { useEffect, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  ArrowDownCircle,
  Heart,
  CircleDollarSign,
  ArrowUp,
  X,
} from 'lucide-react';
import { StudioCommentIcon } from './StudioIcons';
import {
  ChannelProfile,
  DashboardSectionId,
  LayoutConfig,
  StudioTab,
  VideoItem,
} from '../types/studio';
import {
  formatCurrency,
  formatExactSubscribers,
  formatStudioNumber,
} from '../utils/format';
import { ChannelAvatar, VideoThumbnail } from './MediaThumb';

interface DashboardViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  onNavigateTab: (tab: StudioTab) => void;
  onSelectVideo: (video: VideoItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  channel,
  layout,
  onNavigateTab,
  onSelectVideo,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    if (channel.mode === 'monetized') return {};
    const firstId = channel.videos[0]?.id;
    return firstId ? { [firstId]: true } : {};
  });

  useEffect(() => {
    if (channel.mode === 'monetized') {
      setExpandedIds({});
    } else {
      const firstId = channel.videos[0]?.id;
      setExpandedIds(firstId ? { [firstId]: true } : {});
    }
  }, [channel.id, channel.mode]);

  const [showCreatorRoundup, setShowCreatorRoundup] = useState(true);

  const isCompact = layout.density === 'compact';
  const cardPad = isCompact ? 'px-3.5 py-3' : 'px-4 py-3.5';
  const sectionGap = isCompact ? 'space-y-4' : 'space-y-6';

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderSection = (sectionId: DashboardSectionId) => {
    if (!layout.visibleDashboardSections[sectionId]) return null;

    if (sectionId === 'channelAnalytics') {
      const isMonetized = channel.mode === 'monetized';
      const showSubs = isMonetized || layout.showDashboardSubsCard;
      const showRevenue = isMonetized && layout.showDashboardRevenueCard;
      const metricCards = [
        {
          label: 'Views',
          value: formatStudioNumber(
            channel.analytics.views28d,
            layout.numberSystem
          ),
        },
        {
          label: 'Watch time (hours)',
          value: formatStudioNumber(
            channel.analytics.watchTimeHours28d,
            layout.numberSystem
          ),
        },
        ...(showSubs
          ? [
              {
                label: 'Subscribers',
                value: formatStudioNumber(
                  channel.analytics.subscribers28d,
                  layout.numberSystem,
                  { signed: true }
                ),
              },
            ]
          : []),
        ...(showRevenue
          ? [
              {
                label: 'Estimated revenue',
                value: formatCurrency(
                  channel.earnings.estimatedRevenue28d,
                  channel.earnings.currency
                ),
              },
            ]
          : []),
      ];

      return (
        <section key="channelAnalytics">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[21px] font-bold text-[#f1f1f1] tracking-[-0.015em]">
              Channel analytics
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-[14px] text-[#aaaaaa] hover:text-white transition-colors"
            >
              {channel.analytics.dateRangeLabel}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {metricCards.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className={`dashboard-metric-card text-left bg-[#1a1a1a] hover:bg-[#232323] active:scale-[0.99] transition-all rounded-[14px] ${cardPad} border border-white/[0.05]`}
              >
                <div className="text-[13.5px] text-[#aaaaaa] truncate">
                  {m.label}
                </div>
                <div
                  className={`mt-2 font-studio-sans font-bold tracking-[-0.02em] text-[#ffffff] leading-none ${
                    isCompact ? 'text-[23px]' : 'text-[25px]'
                  }`}
                >
                  {m.value}
                </div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (sectionId === 'latestContent') {
      const latestVideos = channel.videos.slice(0, 3);
      return (
        <section key="latestContent">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[21px] font-bold text-[#f1f1f1] tracking-[-0.015em]">
              Latest published content
            </h2>
            {channel.videos.length > 3 && (
              <button
                type="button"
                onClick={() => onNavigateTab('content')}
                className="text-[13.5px] text-[#aaaaaa] hover:text-white transition-colors"
              >
                View all
              </button>
            )}
          </div>

          {latestVideos.length === 0 ? (
            <div className="bg-[#1a1a1a] rounded-2xl p-5 text-center border border-white/[0.04]">
              <p className="text-[13px] text-[#aaaaaa]">
                No published content yet.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {latestVideos.map((video) => {
                const isExpanded = !!expandedIds[video.id];
                const isLowViews = video.views <= 5;
                return (
                  <div
                    key={video.id}
                    className="dashboard-video-card bg-[#1a1a1a] rounded-2xl border border-white/[0.04] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className="w-full text-left flex items-center gap-4 px-4 py-3.5 hover:bg-white/[0.02] transition-colors"
                    >
                      <VideoThumbnail
                        src={video.thumbnail}
                        title={video.title}
                        palette={video.thumbnailPalette}
                        isShort={video.isShort}
                        size="dashboard"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[15.5px] font-normal text-[#f1f1f1] truncate leading-snug">
                          {video.title}
                        </div>
                        <div className="text-[14px] text-[#aaaaaa] mt-1.5 truncate">
                          {video.publishedLabel}
                        </div>
                      </div>
                    </button>

                    <div className="mx-4 flex items-center justify-between py-3 border-t border-white/[0.08]">
                      <div className="flex items-center gap-5 text-[14.5px] text-[#e5e5e5] tabular-nums">
                        {channel.mode === 'monetized' && (
                          <CircleDollarSign
                            aria-label="Monetized"
                            className="w-[18px] h-[18px] text-[#2ba640] shrink-0"
                          />
                        )}
                        <span className="flex items-center gap-2">
                          <svg aria-label="Views" viewBox="0 0 24 24" className="w-[19px] h-[19px] text-[#f1f1f1] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4v16h16" /><path d="M8.5 16.5v-4.5 M12.5 16.5V7 M16.5 16.5v-6.5" /></svg>
                          {formatStudioNumber(video.views, layout.numberSystem)}
                        </span>
                        <span className="flex items-center gap-2">
                          <Heart className="w-[19px] h-[19px] text-[#f1f1f1] shrink-0" strokeWidth={1.85} />
                          {video.likesUnavailable
                            ? '–'
                            : formatStudioNumber(video.likes, layout.numberSystem)}
                        </span>
                        <span className="flex items-center gap-2">
                          <StudioCommentIcon className="w-[20px] h-[20px] text-[#f1f1f1] shrink-0" strokeWidth={1.75} />
                          {formatStudioNumber(
                            video.comments,
                            layout.numberSystem
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleExpand(video.id)}
                        aria-label={isExpanded ? 'Collapse metrics' : 'Expand metrics'}
                        className="dashboard-expand-button w-8 h-8 -mr-1.5 flex items-center justify-center rounded-full text-[#aaaaaa] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5" strokeWidth={1.9} />
                        ) : (
                          <ChevronDown className="w-5 h-5" strokeWidth={1.9} />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="dashboard-video-metrics mx-4 pb-4 pt-3 border-t border-white/[0.08] space-y-3.5 text-[15px]">
                        <button
                          type="button"
                          onClick={() => onSelectVideo(video)}
                          className="dashboard-ranking-row w-full flex items-center justify-between text-[#f1f1f1] hover:opacity-80 transition-opacity"
                        >
                          <span>Ranking by views</span>
                          <span className="flex items-center gap-2 font-normal text-[#f1f1f1] tabular-nums">
                            {video.ranking} of {video.rankingOutOf}
                            <ChevronRight className="w-[19px] h-[19px] text-[#aaaaaa]" strokeWidth={2} />
                          </span>
                        </button>
                        <div className="flex items-center justify-between text-[#f1f1f1]">
                          <span>Views</span>
                          <span className="flex items-center gap-2.5 font-normal text-[#f1f1f1] tabular-nums">
                            {formatStudioNumber(
                              video.views,
                              layout.numberSystem
                            )}
                            {isLowViews ? (
                              <ArrowDownCircle className="w-[21px] h-[21px] text-[#aaaaaa]" strokeWidth={1.9} />
                            ) : (
                              <CheckCircle2 className="w-[21px] h-[21px] text-[#0f7d18] shrink-0" strokeWidth={2} />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#f1f1f1]">
                          <span>Average percentage viewed</span>
                          <span className="flex items-center gap-2.5 font-normal text-[#f1f1f1] tabular-nums">
                            {video.avgPercentageViewed}
                            <span
                              aria-label="Above typical"
                              className="dashboard-up-badge inline-flex items-center justify-center w-[20px] h-[20px] rounded-full bg-[#0f7d18] text-white shrink-0"
                            >
                              <ArrowUp className="w-[12px] h-[12px]" strokeWidth={3} />
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#f1f1f1]">
                          <span>Likes</span>
                          <span className="flex items-center gap-2.5 font-normal text-[#f1f1f1] tabular-nums">
                            {video.likesUnavailable || video.likes <= 0
                              ? '–'
                              : formatStudioNumber(
                                  video.likes,
                                  layout.numberSystem
                                )}
                            {!video.likesUnavailable && video.likes > 0 && (
                              <CheckCircle2 className="w-[21px] h-[21px] text-[#0f7d18] shrink-0" strokeWidth={2} />
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    }

    if (sectionId === 'comments') {
      const previewComments = channel.comments.slice(0, 2);
      return (
        <section key="comments">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[16px] font-bold text-[#f1f1f1] tracking-tight">
              Comments
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('community')}
              className="text-[12px] text-[#aaaaaa] hover:text-white transition-colors"
            >
              View all
            </button>
          </div>
          <div className="space-y-2">
            {previewComments.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigateTab('community')}
                className={`w-full text-left bg-[#1f1f1f] hover:bg-[#262626] rounded-xl ${cardPad} border border-white/[0.04] transition-colors`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] text-[#aaaaaa] truncate mb-1.5">
                      {c.videoTitle}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: c.avatarColor }}
                      >
                        {c.avatarInitial}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11.5px] text-[#aaaaaa] truncate">
                          {c.author} · {c.timeAgo}
                        </div>
                        <div className="text-[13px] text-[#f1f1f1] truncate mt-0.5">
                          {c.text}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <VideoThumbnail
                      src={c.videoThumbnail}
                      title={c.videoTitle}
                      palette={c.videoPalette}
                      size="xs"
                    />
                    {c.hearted && (
                      <Heart className="w-3.5 h-3.5 text-[#ff0033] fill-[#ff0033]" />
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div data-theme-surface="dashboard" className={`${sectionGap} pb-4`}>
      {/* Channel Header */}
      <div className="flex items-center gap-4 pt-2 pb-1">
        <ChannelAvatar
          src={channel.avatar}
          name={channel.name}
          accent={channel.avatarAccent}
          size="xl"
          className="border-0"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-[20px] font-bold text-[#f1f1f1] truncate leading-tight">
            {channel.name}
          </h1>
          <div className="dashboard-subscriber-count font-bold mt-0.5">
            {channel.subscribersUnavailable
              ? '—'
              : formatExactSubscribers(channel.subscribers, layout.numberSystem)}
          </div>
          <div className="text-[14.5px] text-[#aaaaaa] mt-0.5">
            Total subscribers
          </div>
        </div>
      </div>

      {/* Customizable ordered sections */}
      <div className={sectionGap}>
        {layout.dashboardOrder.map((secId) => renderSection(secId))}
      </div>

      {showCreatorRoundup && (
        <section
          aria-label="YouTube Creator Roundup"
          className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-[#0f0f0f] shadow-[0_2px_8px_rgba(0,0,0,0.10)]"
        >
          <div className="relative h-[112px] overflow-hidden bg-white">
            <div className="absolute left-3 top-3 z-10 rounded-md bg-[#f2f2f2] px-2 py-1 text-[10px] font-semibold text-[#333]">
              News
            </div>
            <button
              type="button"
              aria-label="Dismiss Creator Roundup"
              onClick={() => setShowCreatorRoundup(false)}
              className="absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#222] hover:bg-[#eeeeee]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
            <svg viewBox="0 0 620 224" className="h-full w-full" role="img" aria-label="YouTube Creator RoundUp">
              <defs>
                <linearGradient id="roundup-sky" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f5f8ff" />
                  <stop offset="55%" stopColor="#dcecff" />
                  <stop offset="100%" stopColor="#f7e9f4" />
                </linearGradient>
                <linearGradient id="roundup-star" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#b9c9dc" />
                  <stop offset="100%" stopColor="#758ba7" />
                </linearGradient>
              </defs>
              <rect x="0" y="158" width="620" height="66" fill="url(#roundup-sky)" />
              <rect x="186" y="13" width="248" height="38" rx="19" fill="#050505" />
              <text x="310" y="38" textAnchor="middle" fontSize="19" fontWeight="700" fill="#fff">YouTube Creator</text>
              <text x="310" y="151" textAnchor="middle" fontSize="112" fontWeight="900" letterSpacing="-5" fill="#050505">RoundUp</text>
              <path d="M76 166 L103 186 L133 164 L119 199 L139 219 L101 211 L77 229 L82 198 Z" fill="url(#roundup-star)" stroke="#91a3b8" strokeWidth="3" />
              <circle cx="548" cy="26" r="37" fill="#f5b6d2" />
              <circle cx="538" cy="20" r="5" fill="#161616" />
              <circle cx="559" cy="20" r="5" fill="#161616" />
              <path d="M535 36 Q549 51 565 34" fill="none" stroke="#161616" strokeWidth="4" strokeLinecap="round" />
              <path d="M524 2 Q545 -20 566 0" fill="none" stroke="#fff" strokeWidth="8" opacity=".75" />
            </svg>
          </div>
          <div className="px-4 pb-4 pt-3">
            <h3 className="text-[15px] font-semibold leading-snug text-[#0f0f0f]">
              Monthly Creator Roundup
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.4] text-[#303030]">
              Catch up on the latest news, features, and trending updates from top YouTube Creators to help your channel grow
            </p>
            <p className="mt-1.5 text-[12px] text-[#606060]">3 weeks ago</p>
          </div>
        </section>
      )}
    </div>
  );
};
