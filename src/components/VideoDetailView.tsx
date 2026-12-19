import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDownCircle,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Globe,
  Pencil,
  Play,
  Heart,
  MessageSquareText,
} from 'lucide-react';
import { ChannelProfile, LayoutConfig, VideoItem } from '../types/studio';
import { formatCurrency, formatStudioNumber } from '../utils/format';
import { VideoThumbnail } from './MediaThumb';
import {
  AudienceRetentionChart,
  MiniRealtimeBars,
  VideoTypicalBandChart,
} from './StudioCharts';

interface VideoDetailViewProps {
  channel: ChannelProfile;
  video: VideoItem;
  layout: LayoutConfig;
  onBack: () => void;
  onOpenAskStudio?: () => void;
  onNavigateCommunity?: () => void;
}

const DEFAULT_RETENTION_CURVE = [
  138, 136, 128, 121, 115, 108, 98, 84, 76, 71, 67, 64, 61, 59, 57, 56, 48, 48,
];

function computeDefaultAvgDuration(duration: string, avgPctStr: string): string {
  const parts = (duration || '0:18').split(':').map((n) => Number(n) || 0);
  const totalSec =
    parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] || 18;
  const pctNum = parseFloat(avgPctStr.replace(/[^0-9.]/g, ''));
  const ratio = Number.isFinite(pctNum) && pctNum > 0 ? Math.min(pctNum, 150) / 100 : 0.831;
  const avgSec = Math.max(1, Math.round(totalSec * ratio));
  const m = Math.floor(avgSec / 60);
  const s = avgSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const VideoDetailView: React.FC<VideoDetailViewProps> = ({
  channel,
  video,
  layout,
  onBack,
  onOpenAskStudio,
  onNavigateCommunity,
}) => {
  const isMonetized = channel.mode === 'monetized';
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [subTab, setSubTab] = useState<
    'overview' | 'reach' | 'engagement' | 'audience' | 'revenue'
  >('overview');
  const [chartCardIdx, setChartCardIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowAnalytics(false);
    setSubTab('overview');
    setChartCardIdx(0);
  }, [video.id]);

  useEffect(() => {
    if (!isMonetized && subTab === 'revenue') {
      setSubTab('overview');
    }
    if (!isMonetized && chartCardIdx > 1) {
      setChartCardIdx(0);
    }
  }, [isMonetized, subTab, chartCardIdx]);

  const isAboveTypical = video.views > Math.max(video.typicalRangeMax, 0);
  const isBelowTypical = video.views < video.typicalRangeMin;

  const overviewHeadline =
    video.overviewHeadline?.trim() ||
    (isAboveTypical
      ? `Wow! Your work has paid off. This ${video.isShort ? 'Short' : 'video'} is getting noticed.`
      : `Nice! This ${video.isShort ? 'Short' : 'video'} had ${formatStudioNumber(
          video.views,
          layout.numberSystem
        )} views. That's similar to the ${video.typicalRangeMin}–${
          video.typicalRangeMax
        } that you usually get.`);

  const viewsDeltaLabel =
    video.viewsDeltaLabel?.trim() ||
    (isAboveTypical
      ? `${formatStudioNumber(
          Math.max(1, video.views - video.typicalRangeMax),
          layout.numberSystem
        )} more than usual`
      : isBelowTypical
      ? 'Lower than usual'
      : 'About the same as usual');

  const overviewAgeLabel =
    video.overviewAgeLabel?.trim() ||
    video.publishedLabel
      .replace(/^First\s+/i, '')
      .replace(/\s+ago$/i, '') ||
    '8 days';

  const avgPctDisplay =
    video.avgPercentageViewed && video.avgPercentageViewed !== '–'
      ? video.avgPercentageViewed
      : '83.1%';

  const avgViewDuration =
    video.avgViewDuration?.trim() ||
    computeDefaultAvgDuration(video.duration || '0:18', avgPctDisplay);

  const retentionCurve =
    video.retentionCurve && video.retentionCurve.length >= 2
      ? video.retentionCurve
      : DEFAULT_RETENTION_CURVE;

  const realtimeBars =
    video.realtime48hBars && video.realtime48hBars.length > 0
      ? video.realtime48hBars
      : video.realtimeViews48h > 0
      ? [
          0, 0, 0, 1, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0,
        ]
      : Array(48).fill(0);

  const trafficSources =
    video.realtimeTrafficSources && video.realtimeTrafficSources.length > 0
      ? video.realtimeTrafficSources
      : [
          {
            label: video.isShort ? 'Shorts feed' : 'Browse features',
            views: video.realtimeViews48h,
          },
          { label: 'Playlists', views: 0 },
        ];

  const currency = channel.earnings.currency;
  const currencySymbol =
    currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : '$';
  const videoRpm =
    video.videoRpm !== undefined
      ? video.videoRpm
      : Number(
          (video.isShort
            ? Math.max(0.08, channel.earnings.rpm * 0.14)
            : Math.max(0.85, channel.earnings.rpm)
          ).toFixed(2)
        );
  const videoCpm =
    video.videoCpm !== undefined
      ? video.videoCpm
      : Number(
          (video.isShort
            ? Math.max(0.35, channel.earnings.playbackCpm * 0.22)
            : Math.max(2.1, channel.earnings.playbackCpm)
          ).toFixed(2)
        );
  const videoEstimatedRevenue =
    video.estimatedRevenue !== undefined
      ? video.estimatedRevenue
      : Number(Math.max(0, (video.views / 1000) * videoRpm).toFixed(2));

  const cardCount = isMonetized ? 3 : 2;

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = el.scrollLeft / maxScroll;
    const idx = Math.min(cardCount - 1, Math.round(ratio * (cardCount - 1)));
    if (idx !== chartCardIdx) setChartCardIdx(idx);
  };

  const scrollToCard = (idx: number) => {
    setChartCardIdx(idx);
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetLeft = cardCount > 1 ? (idx / (cardCount - 1)) * maxScroll : 0;
    el.scrollTo({
      left: targetLeft,
      behavior: 'smooth',
    });
  };

  const chartBlue = '#19b5e6';
  const revenueTeal = '#26a69a';

  const tabs: ('overview' | 'reach' | 'engagement' | 'audience' | 'revenue')[] =
    isMonetized
      ? ['overview', 'reach', 'engagement', 'audience', 'revenue']
      : ['overview', 'reach', 'engagement', 'audience'];

  // STEP 1: Video Detail screen (opens first when tapping any video)
  if (!showAnalytics) {
    const isLowViews = video.views <= 5;
    return (
      <div className="space-y-3.5 pb-6">
        {/* Top bar matching supplied HTML reference */}
        <div className="sticky top-0 z-20 bg-white dark:bg-[#0f0f0f] flex items-center justify-between -mx-3 px-5 py-3.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 p-1.5 flex items-center justify-center rounded-full hover:bg-[#f0f0f0] dark:hover:bg-white/10 transition-colors duration-200"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#111111] dark:text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="flex items-center gap-[24px]">
            <button
              type="button"
              onClick={() => onOpenAskStudio?.()}
              aria-label="Sparkle"
              className="w-9 h-9 p-1.5 flex items-center justify-center rounded-full text-[#111111] dark:text-white hover:bg-[#f0f0f0] dark:hover:bg-white/10 transition-colors duration-200"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Edit"
              className="w-9 h-9 p-1.5 flex items-center justify-center rounded-full text-[#111111] dark:text-white hover:bg-[#f0f0f0] dark:hover:bg-white/10 transition-colors duration-200"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                <path d="M15 5l4 4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(video.title).catch(() => {});
                }
              }}
              aria-label="Share"
              className="w-9 h-9 p-1.5 flex items-center justify-center rounded-full text-[#111111] dark:text-white hover:bg-[#f0f0f0] dark:hover:bg-white/10 transition-colors duration-200"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 9V5l7 7-7 7v-4c-5 0-8.5 1.5-11 5 1-5 4-10 11-11z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onBack}
              aria-label="Video"
              className="w-9 h-9 p-1.5 flex items-center justify-center rounded-full text-[#111111] dark:text-white hover:bg-[#f0f0f0] dark:hover:bg-white/10 transition-colors duration-200"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="4" ry="4" />
                <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
              </svg>
            </button>
          </div>
        </div>

        {/* Wide Video Hero Thumbnail */}
        <VideoThumbnail
          src={video.thumbnail}
          title={video.title}
          palette={video.thumbnailPalette}
          isShort={video.isShort}
          duration={video.duration}
          size="wide"
        />

        {/* Video Title & Published Date */}
        <div>
          <h1 className="text-[18px] font-bold text-[#ffffff] leading-snug tracking-tight">
            {video.title}
          </h1>
          <div className="text-[12.5px] text-[#aaaaaa] mt-1">
            {video.publishedDate} · Published
          </div>
        </div>

        {/* Visibility, Monetization (if monetized) & Notices Card */}
        <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04] space-y-3 text-[13.5px]">
          <div className="flex items-center gap-4">
            <span className="text-[#aaaaaa] w-24 shrink-0">Visibility</span>
            <span className="flex items-center gap-2 text-[#f1f1f1] font-medium">
              <Globe className="w-[17px] h-[17px] text-[#f1f1f1]" />
              {video.visibility}
            </span>
          </div>
          {isMonetized && (
            <div className="flex items-center gap-4 border-t border-white/[0.06] pt-3">
              <span className="text-[#aaaaaa] w-24 shrink-0">Monetization</span>
              <span className="flex items-center gap-2 text-[#2ba640] font-medium">
                <CircleDollarSign className="w-[17px] h-[17px]" />
                On
              </span>
            </div>
          )}
          <div className="flex items-center gap-4 border-t border-white/[0.06] pt-3">
            <span className="text-[#aaaaaa] w-24 shrink-0">Notices</span>
            <span className="text-[#f1f1f1]">
              {video.notices === 'None' ? '–' : video.notices}
            </span>
          </div>
        </div>

        {/* Video performance card -> Tap to open Video Analytics Overview */}
        <button
          type="button"
          onClick={() => setShowAnalytics(true)}
          className="w-full text-left bg-[#181818] hover:bg-[#222222] active:scale-[0.99] rounded-2xl p-4 border border-white/[0.04] transition-all space-y-3"
        >
          <div>
            <div className="text-[16px] font-bold text-[#ffffff] tracking-tight">
              Video performance
            </div>
            <div className="text-[12.5px] text-[#aaaaaa] mt-0.5">
              {video.publishedLabel}
            </div>
          </div>
          <div className="space-y-3 pt-0.5 text-[14px]">
            <div className="flex items-center justify-between text-[#e5e5e5]">
              <span>Ranking by views</span>
              <span className="flex items-center gap-1 font-medium text-[#f1f1f1] tabular-nums">
                {video.ranking} of {video.rankingOutOf}
                <ChevronRight className="w-4 h-4 text-[#aaaaaa]" />
              </span>
            </div>
            <div className="flex items-center justify-between text-[#e5e5e5]">
              <span>Views</span>
              <span className="flex items-center gap-2 font-medium text-[#f1f1f1] tabular-nums">
                {formatStudioNumber(video.views, layout.numberSystem)}
                {isLowViews ? (
                  <ArrowDownCircle className="w-[18px] h-[18px] text-[#aaaaaa]" />
                ) : (
                  <span className="w-[18px] h-[18px] rounded-full bg-[#2ba640] flex items-center justify-center">
                    <ArrowUp className="w-3 h-3 text-[#0f0f0f] stroke-[3]" />
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#e5e5e5]">
              <span>Average percentage viewed</span>
              <span className="flex items-center gap-2 font-medium text-[#f1f1f1] tabular-nums">
                {avgPctDisplay}
                <span className="w-[18px] h-[18px] rounded-full bg-[#2ba640] flex items-center justify-center">
                  <ArrowUp className="w-3 h-3 text-[#0f0f0f] stroke-[3]" />
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-[#e5e5e5]">
              <span>Likes</span>
              <span className="flex items-center gap-2 font-medium text-[#f1f1f1] tabular-nums">
                {video.likesUnavailable || video.likes <= 0
                  ? '–'
                  : formatStudioNumber(video.likes, layout.numberSystem)}
                {!video.likesUnavailable && video.likes > 0 && (
                  <span className="w-[18px] h-[18px] rounded-full bg-[#2ba640] flex items-center justify-center">
                    <ArrowUp className="w-3 h-3 text-[#0f0f0f] stroke-[3]" />
                  </span>
                )}
              </span>
            </div>
          </div>
        </button>

        {/* Comments Card */}
        <div className="video-detail-comments-card bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
          <div className="flex items-center justify-between mb-3">
            <span className="video-detail-comments-title text-[16px] font-bold text-[#ffffff] tracking-tight">
              Comments
            </span>
            <button
              type="button"
              onClick={() => onNavigateCommunity?.()}
              className="video-detail-comments-button px-3.5 py-1 rounded-full bg-[#282828] hover:bg-[#333333] text-[12px] font-semibold text-white transition-colors"
            >
              View all
            </button>
          </div>
          <div className="video-detail-comments-summary bg-[#222222] rounded-xl px-3.5 py-3.5 text-[13px] text-[#9e9e9e]">
            {video.comments > 0
              ? `${formatStudioNumber(video.comments, layout.numberSystem)} comments on this ${video.isShort ? 'Short' : 'video'}`
              : 'No unresponded comments'}
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: Video Analytics Overview screen (opened when tapping Video performance)
  return (
    <div className="space-y-3.5 pb-6">
      {/* Top Video Analytics Header matching screenshot */}
      <div className="sticky top-0 z-20 bg-[#0f0f0f]/95 backdrop-blur-md -mx-3 px-3 pt-1">
        <div className="flex items-center gap-2.5 py-2">
          <button
            type="button"
            onClick={() => setShowAnalytics(false)}
            className="w-9 h-9 -ml-1.5 flex items-center justify-center rounded-full hover:bg-white/10 active:scale-95 transition-all shrink-0"
            aria-label="Back to video details"
          >
            <ArrowLeft className="w-[22px] h-[22px] text-white" />
          </button>
          <VideoThumbnail
            src={video.thumbnail}
            title={video.title}
            palette={video.thumbnailPalette}
            isShort={video.isShort}
            size="xs"
            className="!w-[26px] !h-[36px] !rounded-[4px] shrink-0"
          />
          <h1 className="text-[17px] font-bold text-white truncate flex-1 tracking-tight">
            {video.title}
          </h1>
          <button
            type="button"
            onClick={() => onOpenAskStudio?.()}
            aria-label="Ask Studio"
            className="w-9 h-9 -mr-1 flex items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-95 transition-all shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[21px] h-[21px] fill-current"
              aria-hidden="true"
            >
              <path d="M12 2.5C12.75 7.7 16.3 11.25 21.5 12C16.3 12.75 12.75 16.3 12 21.5C11.25 16.3 7.7 12.75 2.5 12C7.7 11.25 11.25 7.7 12 2.5Z" />
            </svg>
          </button>
        </div>

        {/* Sub-tabs: Overview | Reach | Engagement | Audience (| Revenue when monetized) */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`px-2 pb-2.5 pt-1 text-[13.5px] font-semibold capitalize whitespace-nowrap relative transition-colors ${
                subTab === t ? 'text-white' : 'text-[#9e9e9e] hover:text-[#d4d4d4]'
              }`}
            >
              {t}
              {subTab === t && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          {/* Centered Insight Headline */}
          <div className="text-center px-3 pt-1">
            <h2 className="text-[18px] font-bold text-[#ffffff] leading-[1.32] tracking-tight">
              {overviewHeadline}
            </h2>
          </div>

          {/* Swipeable Views, Subscribers (& Estimated revenue when Monetized) Cards */}
          <div>
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3"
            >
              {/* Card 1: Views */}
              <div
                onClick={() => scrollToCard(0)}
                className="min-w-[85%] snap-center bg-[#181818] rounded-2xl p-4 border border-white/[0.04]"
              >
                <div className="text-[13px] text-[#aaaaaa]">Views</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[24px] font-bold text-white tabular-nums tracking-tight leading-none">
                    {formatStudioNumber(video.views, layout.numberSystem)}
                  </span>
                  {isAboveTypical ? (
                    <span className="w-[18px] h-[18px] rounded-full bg-[#2ba640] flex items-center justify-center shrink-0">
                      <ArrowUp className="w-3 h-3 text-[#0f0f0f] stroke-[3]" />
                    </span>
                  ) : isBelowTypical ? (
                    <ArrowDownCircle className="w-[18px] h-[18px] text-[#aaaaaa] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-[18px] h-[18px] text-[#2ba640] shrink-0" />
                  )}
                </div>
                <div
                  className={`text-[12.5px] mt-1 mb-3 ${
                    isAboveTypical ? 'text-[#2ba640]' : 'text-[#aaaaaa]'
                  }`}
                >
                  {viewsDeltaLabel}
                </div>
                <VideoTypicalBandChart
                  views={video.views}
                  typicalMin={video.typicalRangeMin}
                  typicalMax={video.typicalRangeMax}
                  ageLabel={overviewAgeLabel}
                  color={chartBlue}
                  numberSystem={layout.numberSystem}
                  pattern={video.viewsGrowthPattern}
                  showTypicalBand
                />
              </div>

              {/* Card 2: Subscribers */}
              <div
                onClick={() => scrollToCard(1)}
                className="min-w-[85%] snap-center bg-[#181818] rounded-2xl p-4 border border-white/[0.04]"
              >
                <div className="text-[13px] text-[#aaaaaa]">Subscribers</div>
                <div className="text-[24px] font-bold text-white tabular-nums tracking-tight leading-none mt-1">
                  {video.subsGained > 0 ? `+${video.subsGained}` : '0'}
                </div>
                <div className="text-[12.5px] text-transparent select-none mt-1 mb-3">
                  Since published
                </div>
                <VideoTypicalBandChart
                  views={video.subsGained}
                  typicalMin={0}
                  typicalMax={Math.max(3, Math.ceil(video.subsGained * 1.25))}
                  ageLabel={overviewAgeLabel}
                  color={chartBlue}
                  numberSystem={layout.numberSystem}
                  pattern="steady"
                  showTypicalBand={false}
                />
              </div>

              {/* Card 3: Estimated revenue (Monetized channels only) */}
              {isMonetized && (
                <div
                  onClick={() => scrollToCard(2)}
                  className="min-w-[85%] snap-center bg-[#181818] rounded-2xl p-4 border border-white/[0.04]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[#aaaaaa]">
                      Estimated revenue
                    </span>
                    <CircleDollarSign className="w-4 h-4 text-[#2ba640]" />
                  </div>
                  <div className="text-[24px] font-bold text-white tabular-nums tracking-tight leading-none mt-1">
                    {formatCurrency(videoEstimatedRevenue, currency)}
                  </div>
                  <div className="text-[12.5px] text-[#aaaaaa] mt-1 mb-3">
                    Since published
                  </div>
                  <VideoTypicalBandChart
                    views={videoEstimatedRevenue}
                    typicalMin={0}
                    typicalMax={Math.max(0.5, videoEstimatedRevenue * 1.1)}
                    ageLabel={overviewAgeLabel}
                    color={revenueTeal}
                    numberSystem={layout.numberSystem}
                    pattern={video.viewsGrowthPattern || 'steady'}
                    showTypicalBand={false}
                    valuePrefix={currencySymbol}
                  />
                </div>
              )}
            </div>

            {/* Carousel Pagination Dots */}
            <div className="flex items-center justify-center gap-2 mt-3">
              {Array.from({ length: cardCount }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={
                    i === 0
                      ? 'Show views chart'
                      : i === 1
                      ? 'Show subscribers chart'
                      : 'Show estimated revenue chart'
                  }
                  onClick={() => scrollToCard(i)}
                  className={`w-[7px] h-[7px] rounded-full transition-colors ${
                    chartCardIdx === i ? 'bg-white' : 'bg-[#555555]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Monetized Estimated Revenue Section right inside Video Overview */}
          {isMonetized && (
            <button
              type="button"
              onClick={() => setSubTab('revenue')}
              className="w-full text-left bg-[#181818] hover:bg-[#202020] active:scale-[0.99] transition-all rounded-2xl p-4 border border-white/[0.04]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CircleDollarSign className="w-[18px] h-[18px] text-[#2ba640] shrink-0" />
                  <h3 className="text-[17px] font-bold text-white tracking-tight">
                    Estimated revenue
                  </h3>
                </div>
                <ChevronRight className="w-5 h-5 text-[#aaaaaa]" />
              </div>
              <div className="text-[24px] font-bold text-white tabular-nums tracking-tight mt-2 leading-none">
                {formatCurrency(videoEstimatedRevenue, currency)}
              </div>
              <div className="text-[12.5px] text-[#aaaaaa] mt-1">
                Since published · Lifetime
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-3 pt-3 border-t border-white/[0.06]">
                <div>
                  <div className="text-[11.5px] text-[#aaaaaa]">RPM</div>
                  <div className="text-[14.5px] font-semibold text-white tabular-nums mt-0.5">
                    {formatCurrency(videoRpm, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#aaaaaa]">
                    Playback-based CPM
                  </div>
                  <div className="text-[14.5px] font-semibold text-white tabular-nums mt-0.5">
                    {formatCurrency(videoCpm, currency)}
                  </div>
                </div>
              </div>
            </button>
          )}

          {/* Audience Retention Card */}
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-[17px] font-bold text-white tracking-tight">
                Audience retention
              </h3>
              <span className="text-[15.5px] font-medium text-[#f1f1f1] tabular-nums shrink-0">
                {avgViewDuration} ({avgPctDisplay})
              </span>
            </div>
            <div className="text-[13px] text-[#aaaaaa] mt-0.5 mb-3">
              Average view duration · Lifetime
            </div>
            <AudienceRetentionChart
              curve={retentionCurve}
              durationLabel={video.duration || '0:18'}
              color="#d84c96"
            />
          </div>

          {/* Real Time Card */}
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <h3 className="text-[17px] font-bold text-white tracking-tight">
              Real time
            </h3>

            <div className="flex items-end justify-between gap-4 mt-2 pb-4 border-b border-white/[0.08]">
              <div>
                <div className="text-[26px] font-bold text-white tabular-nums leading-none">
                  {formatStudioNumber(video.realtimeViews48h, layout.numberSystem)}
                </div>
                <div className="text-[13px] text-[#aaaaaa] mt-1.5">
                  Views · 48 hours
                </div>
              </div>
              <div className="w-[54%] max-w-[190px]">
                <MiniRealtimeBars
                  bars={realtimeBars}
                  total={video.realtimeViews48h}
                  color={chartBlue}
                  heightClass="h-11"
                />
              </div>
            </div>

            <div className="pt-3.5">
              <div className="text-[14px] font-semibold text-[#f1f1f1] mb-3">
                Top traffic sources
              </div>
              <div className="space-y-3">
                {trafficSources.map((src, idx) => (
                  <div
                    key={`${src.label}-${idx}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-[14px] text-[#e5e5e5] truncate">
                      {src.label}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[14px] font-medium text-white tabular-nums">
                        {formatStudioNumber(src.views, layout.numberSystem)}
                      </span>
                      <div className="w-[62px]">
                        <MiniRealtimeBars
                          bars={
                            src.views > 0
                              ? [
                                  0, 0, 0, 1, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0,
                                  0, 0, 0, 0, 1, 0, 0, 0, 0,
                                ]
                              : Array(24).fill(0)
                          }
                          total={src.views}
                          color={chartBlue}
                          heightClass="h-5"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REACH TAB */}
      {subTab === 'reach' && (
        <div className="space-y-3.5">
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[13px] text-[#aaaaaa]">
              {video.isShort ? 'Shown in feed' : 'Impressions'}
            </div>
            <div className="text-[24px] font-bold text-white tabular-nums mt-1">
              {formatStudioNumber(
                Math.round(video.views * 1.48),
                layout.numberSystem
              )}
            </div>
            <div className="text-[12.5px] text-[#aaaaaa] mt-0.5">Lifetime</div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04] space-y-3">
            <div className="text-[15px] font-bold text-white">
              How viewers found this {video.isShort ? 'Short' : 'video'}
            </div>
            {[
              { label: video.isShort ? 'Shorts feed' : 'Browse features', pct: 86.4 },
              { label: 'Channel pages', pct: 7.2 },
              { label: 'YouTube search', pct: 4.5 },
              { label: 'Other YouTube features', pct: 1.9 },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#e5e5e5]">{item.label}</span>
                  <span className="text-white font-medium tabular-nums">
                    {item.pct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#2a2a2a] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#19b5e6]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ENGAGEMENT TAB */}
      {subTab === 'engagement' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
              <div className="flex items-center gap-1.5 text-[12.5px] text-[#aaaaaa]">
                <Heart className="w-[18px] h-[18px] text-[#aaaaaa] shrink-0" strokeWidth={2} /> Likes
              </div>
              <div className="text-[22px] font-bold text-white tabular-nums mt-1.5">
                {video.likesUnavailable
                  ? '–'
                  : formatStudioNumber(video.likes, layout.numberSystem)}
              </div>
            </div>
            <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
              <div className="flex items-center gap-1.5 text-[12.5px] text-[#aaaaaa]">
                <MessageSquareText className="w-3.5 h-3.5" /> Comments
              </div>
              <div className="text-[22px] font-bold text-white tabular-nums mt-1.5">
                {formatStudioNumber(video.comments, layout.numberSystem)}
              </div>
            </div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-[16px] font-bold text-white">
                Audience retention
              </div>
              <span className="text-[14.5px] font-medium text-[#f1f1f1] tabular-nums">
                {avgViewDuration} ({avgPctDisplay})
              </span>
            </div>
            <div className="text-[12.5px] text-[#aaaaaa] mt-0.5 mb-3">
              Average view duration · Lifetime
            </div>
            <AudienceRetentionChart
              curve={retentionCurve}
              durationLabel={video.duration || '0:18'}
              color="#d84c96"
            />
          </div>
        </div>
      )}

      {/* AUDIENCE TAB */}
      {subTab === 'audience' && (
        <div className="space-y-3.5">
          {/* Audience insights matching the YouTube Studio Audience report */}
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[13px] text-[#aaaaaa]">Unique viewers</div>
            <div className="text-[24px] font-bold text-white tabular-nums mt-1">11.8K</div>
            <div className="mt-3 flex h-16 items-end gap-1 border-b border-white/[0.08]">
              {[8, 92, 18, 4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2].map((v, i) => (
                <div key={i} className="flex-1 rounded-t-sm bg-[#a855f7]" style={{ height: `${v}%`, opacity: i < 3 ? 1 : 0.55 }} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-[#888888]"><span>Since published</span><span>Latest</span></div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[15px] font-bold text-white">Audience by watch behavior</div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">Unique viewers · Since published</div>
            <div className="flex h-2 overflow-hidden rounded-full bg-[#333333]"><div className="bg-[#3b0764]" style={{width:'99.3%'}}/><div className="bg-[#9333ea]" style={{width:'0.7%'}}/><div className="bg-[#c084fc]" style={{width:'0.1%'}}/></div>
            {[['New viewers','99.3%','#3b0764'],['Casual viewers','0.7%','#9333ea'],['Regular viewers','<0.1%','#c084fc']].map(([label,value,color]) => <div key={label} className="mt-2 flex items-center justify-between text-[12.5px]"><span className="flex items-center gap-2 text-[#dddddd]"><span className="h-2 w-2 rounded-full" style={{backgroundColor:color}}/>{label}</span><span className="text-white">{value}</span></div>)}
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[15px] font-bold text-white">Viewers also watch</div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5">Last 90 days</div>
            <div className="mt-4 text-[12.5px] text-[#aaaaaa]">Not enough data to show this report</div>
          </div>

          {[
            {title:'Device type',subtitle:'Watch time (hours) · Since published',items:[['Mobile',94.5],['TV',2.7],['Tablet',2.4],['Computer',0.3]]},
            {title:'Age',subtitle:'Since published · Views',items:[['13–17 years',1.7],['18–24 years',14.8],['25–34 years',61.3],['35–44 years',16.4],['45–54 years',3.2],['55–64 years',1.8],['65+ years',0.7]]},
            {title:'Gender',subtitle:'Since published · Views',items:[['Male',57.7],['Female',42.3],['User-specified',0.0]]},
            {title:'Top subtitle/CC languages',subtitle:'Views · Since published',items:[['No subtitles/CC',100.0]]},
            {title:'Watch time from subscribers',subtitle:'Watch time (hours) · Since published',items:[['Not subscribed',99.7],['Subscribed',0.3]]},
          ].map((section) => (
            <div key={section.title} className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
              <div className="text-[15px] font-bold text-white">{section.title}</div>
              <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">{section.subtitle}</div>
              <div className="space-y-3">
                {section.items.map(([label,percent]) => (
                  <div key={label}>
                    <div className="mb-1 flex items-center justify-between text-[12.5px]"><span className="text-[#dddddd]">{label}</span><span className="font-semibold tabular-nums text-white">{Number(percent).toFixed(1)}%</span></div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#303030]"><div className="h-full rounded-full bg-[#a855f7]" style={{width:`${Math.min(100,Number(percent))}%`}}/></div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Dedicated Top geographies card */}
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[15px] font-bold text-white">Top geographies</div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">Views · Since published</div>
            <div className="space-y-3">
              {[
                { country: 'India', views: 65.1 },
                { country: 'Iraq', views: 5.2 },
                { country: 'Bangladesh', views: 2.4 },
              ].map((item) => (
                <div key={item.country}>
                  <div className="mb-1 flex items-center justify-between text-[12.5px]">
                    <span className="text-[#dddddd]">{item.country}</span>
                    <span className="font-semibold tabular-nums text-white">{item.views.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#303030]">
                    <div className="h-full rounded-full bg-[#a855f7]" style={{ width: `${item.views}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="text-[13px] text-[#aaaaaa]">Subscribers gained</div>
            <div className="text-[24px] font-bold text-white tabular-nums mt-1">
              {video.subsGained > 0 ? `+${video.subsGained}` : '0'}
            </div>
            <div className="text-[12.5px] text-[#aaaaaa] mt-0.5">
              Since published · {overviewAgeLabel}
            </div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04] space-y-3 text-[13.5px]">
            <div className="text-[15px] font-bold text-white">Video details</div>
            <div className="flex items-center justify-between">
              <span className="text-[#aaaaaa]">Visibility</span>
              <span className="flex items-center gap-1.5 text-white font-medium">
                <Globe className="w-4 h-4 text-[#2ba640]" />
                {video.visibility}
              </span>
            </div>
            {isMonetized && (
              <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                <span className="text-[#aaaaaa]">Monetization</span>
                <span className="flex items-center gap-1.5 text-[#2ba640] font-medium">
                  <CircleDollarSign className="w-4 h-4" />
                  On
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
              <span className="text-[#aaaaaa]">Published</span>
              <span className="text-white">{video.publishedDate}</span>
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
              <span className="text-[#aaaaaa]">Ranking by views</span>
              <span className="text-white tabular-nums">
                {video.ranking} of {video.rankingOutOf}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
              <span className="text-[#aaaaaa]">Notices</span>
              <span className="text-white">{video.notices}</span>
            </div>
          </div>
        </div>
      )}

      {/* REVENUE TAB (Monetized Channels Only) */}
      {subTab === 'revenue' && isMonetized && (
        <div className="space-y-3.5">
          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#aaaaaa]">
                Estimated revenue
              </span>
              <CircleDollarSign className="w-4 h-4 text-[#2ba640]" />
            </div>
            <div className="text-[26px] font-bold text-white tabular-nums tracking-tight mt-1 leading-none">
              {formatCurrency(videoEstimatedRevenue, currency)}
            </div>
            <div className="text-[12.5px] text-[#aaaaaa] mt-1 mb-3">
              Since published · Lifetime
            </div>
            <VideoTypicalBandChart
              views={videoEstimatedRevenue}
              typicalMin={0}
              typicalMax={Math.max(0.5, videoEstimatedRevenue * 1.1)}
              ageLabel={overviewAgeLabel}
              color={revenueTeal}
              numberSystem={layout.numberSystem}
              pattern={video.viewsGrowthPattern || 'steady'}
              showTypicalBand={false}
              valuePrefix={currencySymbol}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
              <div className="text-[12.5px] text-[#aaaaaa]">RPM</div>
              <div className="text-[21px] font-bold text-white tabular-nums mt-1.5">
                {formatCurrency(videoRpm, currency)}
              </div>
              <div className="text-[11.5px] text-[#888888] mt-0.5">
                Per 1K views
              </div>
            </div>
            <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04]">
              <div className="text-[12.5px] text-[#aaaaaa]">
                Playback-based CPM
              </div>
              <div className="text-[21px] font-bold text-white tabular-nums mt-1.5">
                {formatCurrency(videoCpm, currency)}
              </div>
              <div className="text-[11.5px] text-[#888888] mt-0.5">
                Per 1K playbacks
              </div>
            </div>
          </div>

          <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.04] space-y-3">
            <div className="text-[15px] font-bold text-white">
              How you make money
            </div>
            {[
              {
                label: video.isShort ? 'Shorts Feed ads' : 'Watch Page ads',
                pct: 84,
                amount: Number((videoEstimatedRevenue * 0.84).toFixed(2)),
              },
              {
                label: 'YouTube Premium',
                pct: 16,
                amount: Number((videoEstimatedRevenue * 0.16).toFixed(2)),
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13.5px]">
                  <span className="text-[#e5e5e5]">{row.label}</span>
                  <span className="text-white font-semibold tabular-nums">
                    {formatCurrency(row.amount, currency)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#2a2a2a] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#26a69a]"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
