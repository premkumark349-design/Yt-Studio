import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Calendar,
  Search,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  AnalyticsSubTab,
  AnalyticsWidgetId,
  ChannelProfile,
  LayoutConfig,
  VideoItem,
} from '../types/studio';
import {
  formatCurrency,
  formatStudioNumber,
  getCurrencySymbol,
} from '../utils/format';
import {
  RealtimeBarChart,
  StudioLineChart,
  ViewerHeatmapChart,
} from './StudioCharts';
import { VideoThumbnail } from './MediaThumb';

interface AnalyticsViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  onSelectVideo: (video: VideoItem) => void;
}

const TIMEFRAMES = ['7D', '28D', '90D', '365D', 'Dec', 'Nov'] as const;

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  channel,
  layout,
  onSelectVideo,
}) => {
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('overview');
  const [overviewDot, setOverviewDot] = useState(0);
  const [recapDot, setRecapDot] = useState(0);
  const [contentDot, setContentDot] = useState(0);
  const [audienceDot, setAudienceDot] = useState(0);
  const [revenueFilter, setRevenueFilter] = useState<
    'All' | 'Watch Page ads' | 'Shorts Feed ads' | 'Supers'
  >('All');
  const [showTopContentDetail, setShowTopContentDetail] = useState(false);
  const [topContentPeriod, setTopContentPeriod] = useState<string>('28D');
  const [trendQuery, setTrendQuery] = useState('');

  const { analytics, earnings } = channel;
  const isCompact = layout.density === 'compact';
  const cardPad = isCompact ? 'p-3.5' : 'p-4';

  const topVideos = useMemo(
    () => [...channel.videos].sort((a, b) => b.views - a.views),
    [channel.videos]
  );

  const realtimeVideos = useMemo(
    () =>
      [...channel.videos]
        .sort((a, b) => b.realtimeViews48h - a.realtimeViews48h)
        .slice(0, 5),
    [channel.videos]
  );

  const periodMultiplier =
    topContentPeriod === '7D'
      ? 0.35
      : topContentPeriod === '90D'
      ? 1.9
      : topContentPeriod === '365D'
      ? 3.2
      : topContentPeriod === 'Dec'
      ? 0.45
      : topContentPeriod === 'Nov'
      ? 0.85
      : 1;

  // Top content full-screen drill-down matching 0:29 in recording
  if (showTopContentDetail) {
    const maxViews = Math.max(
      ...topVideos.map((v) => Math.round(v.views * periodMultiplier)),
      1
    );
    return (
      <div className="space-y-3 pb-6">
        <div className="flex items-center gap-2 -mx-3 px-3 py-1.5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => setShowTopContentDetail(false)}
            className="w-9 h-9 -ml-1 flex items-center justify-center rounded-full hover:bg-white/10"
            aria-label="Back to Analytics"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-[17px] font-bold text-white">Top content</h2>
        </div>

        {/* Period chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTopContentPeriod(tf)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors ${
                topContentPeriod === tf
                  ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                  : 'bg-[#272727] text-[#e5e5e5] hover:bg-[#333333]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.05] text-[12px] text-[#cccccc]">
          Views include co-views as of 16 November 2026
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#aaaaaa] pt-1">
          <span>
            {analytics.chartStartLabel} – {analytics.chartEndLabel} 2026
          </span>
          <span>Views</span>
        </div>

        <div className="space-y-3">
          {topVideos.map((v) => {
            const scaled = Math.round(v.views * periodMultiplier);
            const pct = Math.max(4, (scaled / maxViews) * 100);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="w-full text-left flex items-center gap-3 hover:bg-white/[0.03] p-1.5 -mx-1.5 rounded-lg transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  isShort={v.isShort}
                  size="xs"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-[#f1f1f1] truncate">
                      {v.title}
                    </span>
                    <span className="text-[13px] font-semibold text-[#f1f1f1] tabular-nums shrink-0">
                      {formatStudioNumber(scaled, layout.numberSystem)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[#2a2a2a] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: layout.accentColor,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const subTabs: { id: AnalyticsSubTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'content', label: 'Content' },
    { id: 'audience', label: 'Audience' },
    ...(channel.mode === 'monetized'
      ? [{ id: 'revenue' as const, label: 'Revenue' }]
      : []),
    { id: 'trends', label: 'Trends' },
  ];

  // If user switches from monetized to non-monetized while on revenue tab
  const activeSubTab: AnalyticsSubTab =
    subTab === 'revenue' && channel.mode !== 'monetized' ? 'overview' : subTab;

  const overviewCards = [
    {
      id: 'views',
      label: 'Views',
      value: formatStudioNumber(analytics.views28d, layout.numberSystem),
      series: analytics.viewsSeries,
      color: layout.accentColor,
      prefix: '',
    },
    {
      id: 'watchTime',
      label: 'Watch time (hours)',
      value: formatStudioNumber(analytics.watchTimeHours28d, layout.numberSystem),
      series: analytics.watchTimeSeries,
      color: layout.accentColor,
      prefix: '',
    },
    {
      id: 'subs',
      label: 'Subscribers',
      value: formatStudioNumber(analytics.subscribers28d, layout.numberSystem, {
        signed: true,
      }),
      series: analytics.subscribersSeries,
      color: layout.accentColor,
      prefix: '',
    },
    ...(channel.mode === 'monetized'
      ? [
          {
            id: 'rev',
            label: 'Estimated revenue',
            value: formatCurrency(
              earnings.estimatedRevenue28d,
              earnings.currency
            ),
            series: earnings.revenueSeries,
            color: '#2ba640',
            prefix: getCurrencySymbol(earnings.currency),
          },
        ]
      : []),
  ];

  const renderOverviewWidget = (widgetId: AnalyticsWidgetId) => {
    if (!layout.visibleAnalyticsWidgets[widgetId]) return null;

    if (widgetId === 'kpiCarousel') {
      return (
        <div key="kpiCarousel">
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3">
            {overviewCards.map((card, idx) => (
              <div
                key={card.id}
                onClick={() => setOverviewDot(idx)}
                className={`min-w-[84%] sm:min-w-[46%] lg:min-w-[32%] snap-start bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}
              >
                <div>
                  <div className="text-[12.5px] text-[#aaaaaa]">
                    {card.label}
                  </div>
                  <div className="text-[22px] font-bold text-[#ffffff] tabular-nums mt-0.5 tracking-tight">
                    <span className="inline-flex items-center gap-1.5">
                      {card.value}
                      <span aria-label="Up" className="inline-flex items-center justify-center w-[15px] h-[15px] rounded-full bg-[#2ba640] text-white shrink-0">
                        <ArrowUp className="w-[10px] h-[10px]" strokeWidth={3} />
                      </span>
                    </span>
                  </div>
                </div>
                <div className="mt-2">
                  <StudioLineChart
                    data={card.series}
                    color={card.color}
                    startLabel={analytics.chartStartLabel}
                    endLabel={analytics.chartEndLabel}
                    numberSystem={layout.numberSystem}
                    styleMode={layout.chartStyle}
                    showGrid={layout.chartGridLines}
                    valuePrefix={card.prefix}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            {overviewCards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Select ${c.label}`}
                onClick={() => setOverviewDot(idx)}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  overviewDot === idx ? 'bg-white' : 'bg-[#555555]'
                }`}
              />
            ))}
          </div>
        </div>
      );
    }

    if (widgetId === 'recapBanner') {
      const recaps = [
        {
          title: 'Your November recap is here',
          subtitle: `${formatStudioNumber(analytics.views28d, layout.numberSystem)} views in 28 days`,
          iconBg: 'bg-[#3ea6ff]/15 text-[#3ea6ff]',
        },
        {
          title: 'Your weekly recap is here',
          subtitle: 'See what viewers loved most this week',
          iconBg: 'bg-[#a78bfa]/15 text-[#a78bfa]',
        },
      ];
      return (
        <div key="recapBanner">
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3">
            {recaps.map((r, i) => (
              <button
                key={r.title}
                type="button"
                onClick={() => setRecapDot(i)}
                className="min-w-[85%] sm:min-w-[48%] snap-start bg-[#1f1f1f] hover:bg-[#262626] rounded-xl px-3.5 py-3 border border-white/[0.05] flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div>
                  <div className="text-[13.5px] font-semibold text-[#f1f1f1]">
                    {r.title}
                  </div>
                  <div className="text-[11.5px] text-[#aaaaaa] mt-0.5">
                    {r.subtitle}
                  </div>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${r.iconBg}`}
                >
                  <Calendar className="w-5 h-5" />
                </div>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            {[0, 1].map((i) => (
              <span
                key={i}
                className={`w-1.5 h-1.5 rounded-full ${
                  recapDot === i ? 'bg-white' : 'bg-[#555555]'
                }`}
              />
            ))}
          </div>
        </div>
      );
    }

    if (widgetId === 'topContent') {
      return (
        <div
          key="topContent"
          className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}
        >
          <button
            type="button"
            onClick={() => setShowTopContentDetail(true)}
            className="w-full text-left mb-3 group"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-bold text-[#f1f1f1]">
                Top content
              </h3>
              <span className="text-[11.5px] text-[#3ea6ff] group-hover:underline">
                See all
              </span>
            </div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5">
              Views · {analytics.dateRangeLabel}
            </div>
          </button>

          <div className="space-y-2.5">
            {topVideos.slice(0, 5).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="w-full text-left flex items-center gap-2.5 hover:bg-white/[0.03] rounded-lg p-1 -mx-1 transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  isShort={v.isShort}
                  size="xs"
                />
                <div className="text-[13px] text-[#f1f1f1] truncate flex-1">
                  {v.title}
                </div>
                <div className="text-[13px] font-medium text-[#f1f1f1] tabular-nums shrink-0 pl-2">
                  {formatStudioNumber(v.views, layout.numberSystem)}
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (widgetId === 'realtime') {
      return (
        <div
          key="realtime"
          className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15.5px] font-bold text-[#f1f1f1]">
                Real time
              </h3>
              <div className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                {formatStudioNumber(analytics.realtimeViews48h, layout.numberSystem)}
              </div>
              <div className="text-[12px] text-[#aaaaaa]">Views · 48 hours</div>
            </div>
            <div className="w-[54%] pt-2">
              <RealtimeBarChart
                bars={analytics.realtime48hBars}
                color={layout.accentColor}
              />
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {realtimeVideos.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="w-full text-left flex items-center gap-2.5 hover:bg-white/[0.03] rounded-lg p-1 -mx-1 transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  isShort={v.isShort}
                  size="xs"
                />
                <div className="text-[13px] text-[#f1f1f1] truncate flex-1">
                  {v.title}
                </div>
                <div className="text-[13px] font-medium text-[#f1f1f1] tabular-nums shrink-0 w-9 text-right">
                  {formatStudioNumber(v.realtimeViews48h, layout.numberSystem)}
                </div>
                {/* Mini spark bars matching 0:24 */}
                <div className="flex items-end gap-[1.5px] h-4 w-11 shrink-0 border-b border-[#333333]">
                  {[2, 5, 1, 8, 3, 6, 2, 4, 1, 3].map((h, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-t-[1px]"
                      style={{
                        height: `${Math.min(100, h * 11)}%`,
                        backgroundColor: layout.accentColor,
                        opacity: v.realtimeViews48h > 0 ? 0.85 : 0.2,
                      }}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-3.5 pb-4">
      {/* Sub-navigation bar */}
      <div className="flex items-center gap-5 border-b border-white/[0.08] -mx-3 px-3 overflow-x-auto no-scrollbar">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`pb-2.5 text-[13.5px] font-medium whitespace-nowrap relative transition-colors ${
              activeSubTab === tab.id
                ? 'text-white'
                : 'text-[#aaaaaa] hover:text-white'
            }`}
          >
            {tab.label}
            {activeSubTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="space-y-3.5">
          {layout.analyticsOrder.map((wId) => renderOverviewWidget(wId))}
        </div>
      )}

      {/* CONTENT */}
      {activeSubTab === 'content' && (
        <div className="space-y-3.5">
          {/* Swipeable purple cards */}
          <div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3">
              {[
                {
                  label: 'Views',
                  val: formatStudioNumber(analytics.views28d, layout.numberSystem),
                  series: analytics.viewsSeries,
                },
                {
                  label: 'Engaged views',
                  val: formatStudioNumber(
                    analytics.engagedViews28d,
                    layout.numberSystem
                  ),
                  series: analytics.engagedViewsSeries,
                },
                {
                  label: 'Likes',
                  val: formatStudioNumber(analytics.likes28d, layout.numberSystem),
                  series: analytics.likesSeries,
                },
                {
                  label: 'Subscribers',
                  val: formatStudioNumber(
                    analytics.subscribers28d,
                    layout.numberSystem,
                    { signed: true }
                  ),
                  series: analytics.subscribersSeries,
                },
              ].map((card, i) => (
                <div
                  key={card.label}
                  onClick={() => setContentDot(i)}
                  className={`min-w-[84%] sm:min-w-[46%] snap-start bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}
                >
                  <div className="text-[12.5px] text-[#aaaaaa]">{card.label}</div>
                  <div className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                    {card.val}
                  </div>
                  <div className="mt-2">
                    <StudioLineChart
                      data={card.series}
                      color={layout.purpleAccent}
                      startLabel={analytics.chartStartLabel}
                      endLabel={analytics.chartEndLabel}
                      numberSystem={layout.numberSystem}
                      styleMode={layout.chartStyle}
                      showGrid={layout.chartGridLines}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    contentDot === i ? 'bg-white' : 'bg-[#555555]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* How viewers engaged */}
          <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
            <div className="text-[15.5px] font-bold text-[#f1f1f1]">
              How viewers engaged
            </div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5">
              {analytics.dateRangeLabel}
            </div>

            <div className="mt-3.5 h-3.5 w-full rounded-md overflow-hidden flex bg-[#383838]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${analytics.stayedToWatchPct}%`,
                  backgroundColor: layout.purpleAccent,
                }}
              />
            </div>

            <div className="mt-3 flex items-start justify-between">
              <div>
                <div className="text-[15px] font-bold text-white tabular-nums">
                  {analytics.stayedToWatchPct.toFixed(1)}%
                </div>
                <div className="text-[12px] text-[#aaaaaa]">Stayed to watch</div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold text-white tabular-nums">
                  {analytics.swipedAwayPct.toFixed(1)}%
                </div>
                <div className="text-[12px] text-[#aaaaaa]">Swiped away</div>
              </div>
            </div>
          </div>

          {/* Top Shorts */}
          <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
            <div className="text-[15.5px] font-bold text-[#f1f1f1]">
              Top Shorts
            </div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
              Views · {analytics.dateRangeLabel}
            </div>
            <div className="space-y-2.5">
              {topVideos.slice(0, 5).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVideo(v)}
                  className="w-full text-left flex items-center gap-2.5 hover:bg-white/[0.03] rounded-lg p-1 -mx-1"
                >
                  <VideoThumbnail
                    src={v.thumbnail}
                    title={v.title}
                    palette={v.thumbnailPalette}
                    isShort={v.isShort}
                    size="xs"
                  />
                  <div className="text-[13px] text-[#f1f1f1] truncate flex-1">
                    {v.title}
                  </div>
                  <div className="text-[13px] font-medium text-[#f1f1f1] tabular-nums shrink-0">
                    {formatStudioNumber(v.views, layout.numberSystem)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* How viewers find your Shorts */}
          <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
            <div className="text-[15.5px] font-bold text-[#f1f1f1]">
              How viewers find your Shorts
            </div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
              Views · {analytics.dateRangeLabel}
            </div>
            <div className="space-y-3">
              {analytics.trafficSources.map((src) => (
                <div key={src.label}>
                  <div className="flex items-center justify-between text-[13px] mb-1">
                    <span className="text-[#f1f1f1]">{src.label}</span>
                    <span className="font-semibold text-[#f1f1f1] tabular-nums">
                      {src.percent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, src.percent)}%`,
                        backgroundColor: layout.purpleAccent,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AUDIENCE */}
      {activeSubTab === 'audience' && (
        <div className="space-y-3.5">
          {/* Swipeable audience KPIs */}
          <div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3">
              {[
                {
                  label: 'Monthly audience',
                  val: formatStudioNumber(
                    analytics.monthlyAudience,
                    layout.numberSystem
                  ),
                  series: analytics.monthlyAudienceSeries,
                },
                {
                  label: 'Subscribers',
                  val: formatStudioNumber(
                    analytics.subscribers28d,
                    layout.numberSystem,
                    { signed: true }
                  ),
                  series: analytics.subscribersSeries,
                },
              ].map((card, i) => (
                <div
                  key={card.label}
                  onClick={() => setAudienceDot(i)}
                  className={`min-w-[84%] sm:min-w-[48%] snap-start bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}
                >
                  <div className="text-[12.5px] text-[#aaaaaa]">{card.label}</div>
                  <div className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                    {card.val}
                  </div>
                  <div className="mt-2">
                    <StudioLineChart
                      data={card.series}
                      color={layout.purpleAccent}
                      startLabel={analytics.chartStartLabel}
                      endLabel={analytics.chartEndLabel}
                      numberSystem={layout.numberSystem}
                      styleMode={layout.chartStyle}
                      showGrid={layout.chartGridLines}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-1.5 mt-2">
              {[0, 1].map((i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${
                    audienceDot === i ? 'bg-white' : 'bg-[#555555]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Audience by watch behaviour */}
          <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
            <div className="text-[15.5px] font-bold text-[#f1f1f1]">
              Audience by watch behaviour
            </div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5">
              Monthly audience · {analytics.chartEndLabel} 2026
            </div>
            <div className="mt-3 h-3 w-full rounded-md overflow-hidden flex bg-[#303030]">
              <div
                style={{
                  width: `${analytics.audienceBehaviour.newViewers}%`,
                  backgroundColor: '#e9d5ff',
                }}
              />
              <div
                style={{
                  width: `${analytics.audienceBehaviour.casualViewers}%`,
                  backgroundColor: '#a78bfa',
                }}
              />
              <div
                style={{
                  width: `${analytics.audienceBehaviour.regularViewers}%`,
                  backgroundColor: '#c026d3',
                }}
              />
            </div>
            <div className="mt-3 space-y-2 text-[13px]">
              {[
                {
                  label: 'New viewers',
                  val: `${analytics.audienceBehaviour.newViewers.toFixed(1)}%`,
                  color: '#e9d5ff',
                },
                {
                  label: 'Casual viewers',
                  val:
                    analytics.audienceBehaviour.casualViewers < 0.1
                      ? '< 0.1%'
                      : `${analytics.audienceBehaviour.casualViewers.toFixed(1)}%`,
                  color: '#a78bfa',
                },
                {
                  label: 'Regular viewers',
                  val:
                    analytics.audienceBehaviour.regularViewers < 0.1
                      ? '< 0.1%'
                      : `${analytics.audienceBehaviour.regularViewers.toFixed(1)}%`,
                  color: '#c026d3',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 text-[#e5e5e5]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    {row.label}
                  </span>
                  <span className="font-semibold text-white tabular-nums">
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* When your viewers are on YouTube */}
          {layout.showAudienceHeatmap && (
            <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                    When your viewers are on YouTube
                  </div>
                  <div className="text-[12px] text-[#aaaaaa] mt-0.5">
                    Your local time (GMT +0530) · {analytics.dateRangeLabel}
                  </div>
                </div>
              </div>
              <ViewerHeatmapChart
                matrix={analytics.viewerHeatmap}
                accent={layout.purpleAccent}
              />
            </div>
          )}

          {/* Device type, Age, Gender, Watch time from subscribers */}
          {layout.showDemographics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Device type */}
              <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
                <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                  Device type
                </div>
                <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                  Watch time (hours) · {analytics.dateRangeLabel}
                </div>
                <div className="h-3 w-full rounded-md overflow-hidden flex gap-[2px] mb-3">
                  {analytics.deviceTypes.map((d, i) => {
                    const colors = ['#e9d5ff', '#c084fc', '#a855f7', '#d946ef'];
                    return (
                      <div
                        key={d.label}
                        style={{
                          width: `${d.percent}%`,
                          backgroundColor: colors[i % colors.length],
                        }}
                      />
                    );
                  })}
                </div>
                <div className="space-y-2.5 text-[13px]">
                  {analytics.deviceTypes.map((d, i) => {
                    const colors = ['#e9d5ff', '#c084fc', '#a855f7', '#d946ef'];
                    return (
                      <div
                        key={d.label}
                        className="flex items-start justify-between"
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                            style={{ backgroundColor: colors[i % colors.length] }}
                          />
                          <div>
                            <div className="text-[#f1f1f1]">{d.label}</div>
                            {d.sublabel && (
                              <div className="text-[11px] text-[#aaaaaa]">
                                {d.sublabel}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="font-semibold text-white tabular-nums">
                          {d.percent.toFixed(1)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Age */}
              <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
                <div className="text-[15.5px] font-bold text-[#f1f1f1]">Age</div>
                <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                  {analytics.dateRangeLabel} · Views
                </div>
                <div className="space-y-2.5">
                  {analytics.ageGroups.map((g) => (
                    <div key={g.label}>
                      <div className="flex items-center justify-between text-[12.5px] mb-1">
                        <span className="text-[#e5e5e5]">{g.label}</span>
                        <span className="font-semibold text-white tabular-nums">
                          {g.percent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, g.percent)}%`,
                            backgroundColor: layout.purpleAccent,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gender */}
              <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
                <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                  Gender
                </div>
                <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                  {analytics.dateRangeLabel} · Views
                </div>
                <div className="space-y-2.5">
                  {analytics.genderGroups.map((g) => (
                    <div key={g.label}>
                      <div className="flex items-center justify-between text-[12.5px] mb-1">
                        <span className="text-[#e5e5e5]">{g.label}</span>
                        <span className="font-semibold text-white tabular-nums">
                          {g.percent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, g.percent)}%`,
                            backgroundColor: layout.purpleAccent,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top geographies */}
              <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
                <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                  Top geographies
                </div>
                <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                  Views · {analytics.dateRangeLabel}
                </div>
                <div className="space-y-3">
                  {(analytics.topGeographies ?? []).map((g) => (
                    <div key={g.label}>
                      <div className="flex items-center justify-between text-[12.5px] mb-1">
                        <span className="text-[#e5e5e5]">{g.label}</span>
                        <span className="font-semibold text-white tabular-nums">
                          {g.percent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, g.percent)}%`,
                            backgroundColor: layout.purpleAccent,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Watch time from subscribers */}
              <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
                <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                  Watch time from subscribers
                </div>
                <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                  Watch time (hours) · {analytics.dateRangeLabel}
                </div>
                <div className="space-y-3">
                  {[
                    {
                      label: 'Not subscribed',
                      percent: analytics.watchTimeFromSubs.notSubscribed,
                    },
                    {
                      label: 'Subscribed',
                      percent: analytics.watchTimeFromSubs.subscribed,
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between text-[12.5px] mb-1">
                        <span className="text-[#e5e5e5]">{item.label}</span>
                        <span className="font-semibold text-white tabular-nums">
                          {item.percent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, item.percent)}%`,
                            backgroundColor: layout.purpleAccent,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REVENUE (Monetized Mode - Matches YouTube Studio Revenue Screenshot) */}
      {activeSubTab === 'revenue' && channel.mode === 'monetized' && (() => {
        const revenueFilters = [
          'All',
          'Watch Page ads',
          'Shorts Feed ads',
          'Supers',
        ] as const;

        const selectedSource =
          revenueFilter === 'All'
            ? null
            : earnings.sources.find(
                (s) => s.label.toLowerCase() === revenueFilter.toLowerCase()
              );

        const displayedRevenue = selectedSource
          ? selectedSource.amount
          : earnings.estimatedRevenue28d;

        const scaleRatio =
          selectedSource && earnings.estimatedRevenue28d > 0
            ? selectedSource.amount / earnings.estimatedRevenue28d
            : 1;

        const displayedSeries =
          revenueFilter === 'All'
            ? earnings.revenueSeries
            : earnings.revenueSeries.map((v) =>
                Number((v * scaleRatio).toFixed(2))
              );

        const maxMonthlyAmount = Math.max(
          ...earnings.monthlyHistory.map((m) => m.amount),
          1
        );

        const revenueTeal = '#26a69a';

        return (
          <div className="space-y-3">
            {/* Horizontal Filter Chips Row: All | Watch Page ads | Shorts Feed ads | Supers */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pt-0.5">
              {revenueFilters.map((chip) => {
                const isActive = revenueFilter === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setRevenueFilter(chip)}
                    className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#f1f1f1] text-[#0f0f0f] font-semibold'
                        : 'bg-[#272727] text-[#e5e5e5] hover:bg-[#333333]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Card 1: Estimated revenue + Teal Line Chart */}
            <div
              className={`bg-[#1f1f1f] rounded-2xl ${cardPad} border border-white/[0.06]`}
            >
              <div>
                <div className="text-[13px] text-[#aaaaaa] font-medium">
                  Estimated revenue
                </div>
                <div className="text-[26px] font-bold text-[#ffffff] tabular-nums mt-0.5 tracking-tight leading-tight">
                  {formatCurrency(displayedRevenue, earnings.currency)}
                </div>
              </div>

              <div className="mt-3">
                <StudioLineChart
                  data={displayedSeries}
                  color={revenueTeal}
                  startLabel={analytics.chartStartLabel}
                  endLabel={analytics.chartEndLabel}
                  numberSystem={layout.numberSystem}
                  styleMode={layout.chartStyle}
                  showGrid={layout.chartGridLines}
                  height={132}
                  valuePrefix={getCurrencySymbol(earnings.currency)}
                />
              </div>
            </div>

            {/* Card 2: How much you're earning (Estimated · Last 6 months) */}
            <div
              className={`bg-[#1f1f1f] rounded-2xl ${cardPad} border border-white/[0.06]`}
            >
              <div className="mb-4">
                <h3 className="text-[17px] font-bold text-[#f1f1f1] tracking-tight">
                  How much you&apos;re earning
                </h3>
                <div className="text-[12.5px] text-[#aaaaaa] mt-0.5">
                  Estimated · Last 6 months
                </div>
              </div>

              <div className="space-y-4">
                {earnings.monthlyHistory.map((m) => {
                  const scaledAmt = Number((m.amount * scaleRatio).toFixed(2));
                  const scaledMax = Math.max(maxMonthlyAmount * scaleRatio, 0.01);
                  const rawPct = scaledAmt > 0 ? (scaledAmt / scaledMax) * 100 : 0;
                  const barWidth =
                    scaledAmt <= 0 ? 0 : Math.max(1.8, Math.min(100, rawPct));

                  return (
                    <div key={m.month}>
                      <div className="flex items-center justify-between text-[13.5px] mb-1.5">
                        <span className="text-[#f1f1f1] font-normal truncate pr-3">
                          {m.month}
                        </span>
                        <span className="font-medium text-[#f1f1f1] tabular-nums shrink-0">
                          {formatCurrency(scaledAmt, earnings.currency)}
                        </span>
                      </div>
                      <div className="h-[6px] w-full bg-[#2f2f2f] rounded-full overflow-hidden">
                        {barWidth > 0 && (
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: revenueTeal,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Compact RPM & CPM Metrics Strip */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.05]">
                <div className="text-[12px] text-[#aaaaaa]">
                  RPM (per 1K views)
                </div>
                <div className="text-[19px] font-bold text-white tabular-nums mt-0.5">
                  {formatCurrency(earnings.rpm, earnings.currency)}
                </div>
              </div>
              <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.05]">
                <div className="text-[12px] text-[#aaaaaa]">
                  Playback-based CPM
                </div>
                <div className="text-[19px] font-bold text-white tabular-nums mt-0.5">
                  {formatCurrency(earnings.playbackCpm, earnings.currency)}
                </div>
              </div>
            </div>

            {/* How you make money breakdown */}
            <div
              className={`bg-[#1f1f1f] rounded-2xl ${cardPad} border border-white/[0.06]`}
            >
              <div className="text-[15.5px] font-bold text-[#f1f1f1]">
                How you make money
              </div>
              <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">
                Estimated revenue · {analytics.dateRangeLabel}
              </div>
              <div className="space-y-3">
                {earnings.sources.map((src) => (
                  <div key={src.label}>
                    <div className="flex items-center justify-between text-[13px] mb-1">
                      <span className="text-[#f1f1f1]">{src.label}</span>
                      <span className="font-semibold text-white tabular-nums">
                        {formatCurrency(src.amount, earnings.currency)} ·{' '}
                        <span className="text-[#aaaaaa] font-normal">
                          {src.percent.toFixed(1)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, src.percent)}%`,
                          backgroundColor: revenueTeal,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TRENDS */}
      {activeSubTab === 'trends' && (
        <div className="space-y-3.5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15.5px] font-bold text-[#f1f1f1]">
                  Explore topics
                </h3>
                <Info className="w-3.5 h-3.5 text-[#888888]" />
              </div>
              <span className="text-[12px] text-[#aaaaaa] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Saved
              </span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#888888] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trendQuery}
                onChange={(e) => setTrendQuery(e.target.value)}
                placeholder="Search trending topics..."
                className="w-full bg-[#1f1f1f] border border-white/[0.08] rounded-full pl-10 pr-4 py-2 text-[13px] text-white placeholder-[#888888] focus:outline-none focus:border-[#3ea6ff]"
              />
            </div>
          </div>

          <div>
            <h4 className="text-[14.5px] font-bold text-[#f1f1f1] mb-2">
              Top searches
            </h4>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-3 px-3">
              {[
                'short viral editing workflow 2026',
                'daily vlog storytelling hooks',
                'youtube shorts retention tricks',
                'mobile thumbnail design tips',
              ]
                .filter((s) =>
                  !trendQuery.trim()
                    ? true
                    : s.toLowerCase().includes(trendQuery.toLowerCase())
                )
                .map((topic) => (
                  <div
                    key={topic}
                    className="min-w-[210px] bg-[#1f1f1f] border border-white/[0.06] rounded-xl p-3.5"
                  >
                    <div className="text-[13.5px] font-semibold text-white leading-snug">
                      {topic}
                    </div>
                    <div className="text-[11px] text-[#aaaaaa] mt-2">
                      High search volume
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div>
            <h4 className="text-[14.5px] font-bold text-[#f1f1f1] mb-2">
              Recent videos in your niche
            </h4>
            <div className="space-y-2.5">
              {topVideos.slice(0, 3).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVideo(v)}
                  className="w-full text-left bg-[#1f1f1f] rounded-xl overflow-hidden border border-white/[0.05] flex items-center gap-3 p-2.5"
                >
                  <VideoThumbnail
                    src={v.thumbnail}
                    title={v.title}
                    palette={v.thumbnailPalette}
                    isShort={false}
                    duration={v.duration}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-[#f1f1f1] line-clamp-2">
                      {v.title}
                    </div>
                    <div className="text-[11.5px] text-[#aaaaaa] mt-1 tabular-nums">
                      {channel.name} ·{' '}
                      {formatStudioNumber(v.views, layout.numberSystem)} views
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
