import React, { useEffect, useState } from 'react';
import {
  BarChart2,
  ThumbsUp,
  MessageSquareText,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  ArrowDownCircle,
  ArrowUpCircle,
  Heart,
  CircleDollarSign,
  ArrowUp,
} from 'lucide-react';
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
          <div className="flex items-baseline justify-between mb-2.5">
            <h2 className="text-[17px] font-bold text-[#f1f1f1] tracking-tight">
              Channel analytics
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-[12.5px] text-[#aaaaaa] hover:text-white transition-colors"
            >
              {channel.analytics.dateRangeLabel}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {metricCards.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className={`text-left bg-[#1a1a1a] hover:bg-[#232323] active:scale-[0.99] transition-all rounded-2xl ${cardPad} border border-white/[0.04]`}
              >
                <div className="text-[12.5px] text-[#aaaaaa] truncate">
                  {m.label}
                </div>
                <div
                  className={`mt-1.5 font-bold tabular-nums tracking-tight text-[#ffffff] ${
                    isCompact ? 'text-[21px]' : 'text-[24px]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {m.value}
                    <span
                      aria-label="Up"
                      className="inline-flex items-center justify-center w-[15px] h-[15px] rounded-full bg-[#2ba640] text-white shrink-0"
                    >
                      <ArrowUp className="w-[10px] h-[10px]" strokeWidth={3} />
                    </span>
                  </span>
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
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[17px] font-bold text-[#f1f1f1] tracking-tight">
              Latest published content
            </h2>
            {channel.videos.length > 3 && (
              <button
                type="button"
                onClick={() => onNavigateTab('content')}
                className="text-[12.5px] text-[#aaaaaa] hover:text-white transition-colors"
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
                    className="bg-[#1a1a1a] rounded-2xl border border-white/[0.04] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectVideo(video)}
                      className={`w-full text-left flex items-center gap-3.5 ${cardPad} pb-3 hover:bg-white/[0.02] transition-colors`}
                    >
                      <VideoThumbnail
                        src={video.thumbnail}
                        title={video.title}
                        palette={video.thumbnailPalette}
                        isShort={video.isShort}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-medium text-[#f1f1f1] truncate leading-snug">
                          {video.title}
                        </div>
                        <div className="text-[12.5px] text-[#aaaaaa] mt-1 truncate">
                          {video.publishedLabel}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center justify-between px-3.5 py-2.5 border-t border-white/[0.06]">
                      <div className="flex items-center gap-4 text-[13px] text-[#e5e5e5] tabular-nums">
                        {channel.mode === 'monetized' && (
                          <CircleDollarSign
                            aria-label="Monetized"
                            className="w-[17px] h-[17px] text-[#2ba640] shrink-0"
                          />
                        )}
                        <span className="flex items-center gap-1.5">
                          <BarChart2 className="w-[15px] h-[15px] text-[#aaaaaa]" />
                          {formatStudioNumber(video.views, layout.numberSystem)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <ThumbsUp className="w-[15px] h-[15px] text-[#aaaaaa]" />
                          {video.likesUnavailable
                            ? '–'
                            : formatStudioNumber(video.likes, layout.numberSystem)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MessageSquareText className="w-[15px] h-[15px] text-[#aaaaaa]" />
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
                        className="w-7 h-7 -mr-1 flex items-center justify-center rounded-full text-[#aaaaaa] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-3 pb-3 pt-1.5 border-t border-white/[0.06] space-y-2.5 text-[13px]">
                        <button
                          type="button"
                          onClick={() => onSelectVideo(video)}
                          className="w-full flex items-center justify-between text-[#d4d4d4] hover:text-white transition-colors"
                        >
                          <span>Ranking by views</span>
                          <span className="flex items-center gap-1 font-medium text-[#f1f1f1] tabular-nums">
                            {video.ranking} of {video.rankingOutOf}
                            <ChevronRight className="w-4 h-4 text-[#aaaaaa]" />
                          </span>
                        </button>
                        <div className="flex items-center justify-between text-[#d4d4d4]">
                          <span>Views</span>
                          <span className="flex items-center gap-1.5 font-medium text-[#f1f1f1] tabular-nums">
                            {formatStudioNumber(
                              video.views,
                              layout.numberSystem
                            )}
                            {isLowViews ? (
                              <ArrowDownCircle className="w-4 h-4 text-[#aaaaaa]" />
                            ) : (
                              <ArrowUpCircle className="w-4 h-4 text-[#2ba640]" />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#d4d4d4]">
                          <span>Average percentage viewed</span>
                          <span className="font-medium text-[#f1f1f1] tabular-nums">
                            {video.avgPercentageViewed}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#d4d4d4]">
                          <span>Likes</span>
                          <span className="font-medium text-[#f1f1f1] tabular-nums">
                            {video.likesUnavailable || video.likes <= 0
                              ? '–'
                              : formatStudioNumber(
                                  video.likes,
                                  layout.numberSystem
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
      <div className="flex items-center gap-3.5 pt-1">
        <ChannelAvatar
          src={channel.avatar}
          name={channel.name}
          accent={channel.avatarAccent}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-[17px] font-bold text-[#f1f1f1] truncate">
            {channel.name}
          </h1>
          <div className="text-[26px] font-bold text-[#ffffff] leading-tight tabular-nums tracking-tight">
            {channel.subscribersUnavailable
              ? '—'
              : formatExactSubscribers(channel.subscribers, layout.numberSystem)}
          </div>
          <div className="text-[12px] text-[#aaaaaa] mt-0.5">
            Total subscribers
          </div>
        </div>
      </div>

      {/* Customizable ordered sections */}
      <div className={sectionGap}>
        {layout.dashboardOrder.map((secId) => renderSection(secId))}
      </div>
    </div>
  );
};
