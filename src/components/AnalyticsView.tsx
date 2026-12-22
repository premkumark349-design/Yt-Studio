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
  buildRealtimeBars,
  RealtimeAxisBarChart,
  RealtimeBarChart,
  StudioLineChart,
  ViewerHeatmapChart,
} from './StudioCharts';
import { VideoThumbnail } from './MediaThumb';

interface AnalyticsViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  onSelectVideo: (video: VideoItem) => void;
  onOpenAskStudio?: () => void;
  onRegisterBack?: (fn: (() => boolean) | null) => void;
}

const TIMEFRAMES = ['7D', '28D', '90D', '365D', 'Dec', 'Nov'] as const;

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  channel,
  layout,
  onSelectVideo,
  onOpenAskStudio,
  onRegisterBack,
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
  const [showRealtimeDetail, setShowRealtimeDetail] = useState(false);
  const [activeMetricDetail, setActiveMetricDetail] = useState<
    null | 'views' | 'watchTime' | 'subs'
  >(null);
  const [metricRange, setMetricRange] = useState<string>('28D');
  const [metricHoverIdx, setMetricHoverIdx] = useState<number | null>(null);
  const [rtWindow, setRtWindow] = useState<'60 MIN' | '48 HRS'>('48 HRS');
  const [rtType, setRtType] = useState<'All' | 'Videos' | 'Shorts'>('All');
  const [isSubLoading, setIsSubLoading] = useState(false);
  const subTimerRef = React.useRef<number | null>(null);
  const [topContentPeriod, setTopContentPeriod] = useState<string>('28D');
  const [trendQuery, setTrendQuery] = useState('');

  React.useEffect(() => {
    return () => {
      if (subTimerRef.current !== null) {
        window.clearTimeout(subTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!onRegisterBack) return;
    onRegisterBack(() => {
      if (activeMetricDetail) {
        runSubLoad(() => setActiveMetricDetail(null), 240);
        return true;
      }
      if (showRealtimeDetail) {
        runSubLoad(() => setShowRealtimeDetail(false), 240);
        return true;
      }
      if (showTopContentDetail) {
        setShowTopContentDetail(false);
        return true;
      }
      return false;
    });
    return () => onRegisterBack(null);
  }, [onRegisterBack, activeMetricDetail, showRealtimeDetail, showTopContentDetail]);

  const runSubLoad = (action?: () => void, ms = 360) => {
    action?.();
    setIsSubLoading(true);
    if (subTimerRef.current !== null) {
      window.clearTimeout(subTimerRef.current);
    }
    subTimerRef.current = window.setTimeout(() => {
      setIsSubLoading(false);
      subTimerRef.current = null;
    }, ms);
  };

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

  // Overview KPI drill-down: Views, Watch time (hours), Subscribers
  if (activeMetricDetail) {
    const rangeMultiplier =
      metricRange === '7D'
        ? 0.28
        : metricRange === '90D'
        ? 2.15
        : metricRange === '365D'
        ? 4.4
        : metricRange === 'Dec'
        ? 0.62
        : metricRange === 'Nov'
        ? 0.78
        : 1;

    const meta =
      activeMetricDetail === 'views'
        ? {
            title: 'Views',
            label: 'Views',
            baseTotal: analytics.views28d,
            baseSeries: analytics.viewsSeries,
            signed: false,
            decimals: 0,
            comparisonText: '',
          }
        : activeMetricDetail === 'watchTime'
        ? {
            title: 'Watch time (hours)',
            label: 'Watch time (hours)',
            baseTotal: analytics.watchTimeHours28d,
            baseSeries: analytics.watchTimeSeries,
            signed: false,
            decimals: 1,
            comparisonText: '',
          }
        : {
            title: 'Subscribers',
            label: 'Subscribers',
            baseTotal: analytics.subscribers28d,
            baseSeries: analytics.subscribersSeries,
            signed: true,
            decimals: 0,
            comparisonText:
              metricRange === '7D'
                ? '184% more than previous 7 days'
                : metricRange === '90D'
                ? '242% more than previous 90 days'
                : metricRange === '365D'
                ? '318% more than previous 365 days'
                : metricRange === 'Dec'
                ? '148% more than previous month'
                : metricRange === 'Nov'
                ? '96% more than previous month'
                : '556% more than previous 28 days',
          };

    const displayedTotal =
      meta.decimals > 0
        ? Math.max(0, Number((meta.baseTotal * rangeMultiplier).toFixed(1)))
        : Math.max(0, Math.round(meta.baseTotal * rangeMultiplier));

    const formattedTotal = (() => {
      const sign = meta.signed && displayedTotal > 0 ? '+' : '';
      if (meta.decimals > 0) {
        return `${sign}${displayedTotal.toLocaleString(
          layout.numberSystem === 'indian' ? 'en-IN' : 'en-US',
          { minimumFractionDigits: 1, maximumFractionDigits: 1 }
        )}`;
      }
      return `${sign}${displayedTotal.toLocaleString(
        layout.numberSystem === 'indian' ? 'en-IN' : 'en-US'
      )}`;
    })();

    // Build a crisp 28-point daily series proportional to displayedTotal
    const targetPts = metricRange === '7D' ? 7 : 28;
    const rawSource = meta.baseSeries && meta.baseSeries.length >= 2 ? meta.baseSeries : [];
    const dailyWeights =
      activeMetricDetail === 'views'
        ? [
            0.22, 0.34, 0.19, 0.03, 0.06, 0.12, 0.38, 0.05, 0.04, 0.05, 0.25, 0.14, 0.28, 0.72,
            0.18, 0.36, 0.44, 0.12, 0.08, 0.18, 0.58, 0.41, 0.84, 0.56, 0.06, 1.0, 0.19, 0.62,
          ]
        : activeMetricDetail === 'watchTime'
        ? [
            0.18, 0.32, 0.16, 0.04, 0.06, 0.1, 0.36, 0.06, 0.04, 0.05, 0.22, 0.15, 0.31, 0.68,
            0.24, 0.42, 0.26, 0.11, 0.09, 0.28, 0.69, 0.34, 0.41, 0.35, 0.07, 1.0, 0.14, 0.49,
          ]
        : [
            0.09, 0.07, 0.05, 0.02, 0.02, 0.02, 0.18, 0.04, 0.02, 0.04, 0.06, 0.06, 0.24, 0.48,
            0.22, 0.31, 0.44, 0.41, 1.0, 0.47, 0.45, 0.48, 0.17, 0.12, 0.07, 0.91, 0.16, 0.43,
          ];

    const seriesPoints = (() => {
      if (rawSource.length >= 14 && metricRange === '28D') {
        const sSum = rawSource.reduce((a, b) => a + Math.max(0, b), 0);
        const sMax = Math.max(...rawSource, 0);
        if (sSum > 0 && sMax < sSum * 0.45) {
          const factor = displayedTotal / sSum;
          return rawSource.map((v) => Math.max(0, v * factor));
        }
      }
      const sliced = dailyWeights.slice(dailyWeights.length - targetPts);
      const wSum = sliced.reduce((a, b) => a + b, 0) || 1;
      return sliced.map((w) => (w / wSum) * displayedTotal);
    })();

    const rawMax = Math.max(...seriesPoints, meta.decimals > 0 ? 3 : 3);
    const topVal = (() => {
      if (meta.decimals > 0 && rawMax < 10) return Math.ceil(rawMax / 3) * 3;
      if (rawMax <= 3) return 3;
      if (rawMax <= 12) return Math.ceil(rawMax / 3) * 3;
      if (rawMax <= 120) return Math.ceil(rawMax / 30) * 30;
      if (rawMax <= 300) return Math.ceil(rawMax / 30) * 30;
      if (rawMax <= 1500) return Math.ceil(rawMax / 300) * 300;
      if (rawMax <= 6000) return Math.ceil(rawMax / 1500) * 1500;
      if (rawMax <= 18000) return Math.ceil(rawMax / 3000) * 3000;
      if (rawMax <= 54000) return Math.ceil(rawMax / 9000) * 9000;
      const step = Math.pow(10, Math.floor(Math.log10(rawMax / 3)));
      return Math.ceil(rawMax / (step * 3)) * (step * 3);
    })();

    const yTicks = [topVal, (topVal * 2) / 3, topVal / 3, 0];
    const chartW = 320;
    const chartH = 190;
    const padL = 44;
    const padR = 8;
    const padT = 14;
    const padB = 24;
    const cw = chartW - padL - padR;
    const ch = chartH - padT - padB;
    const getX = (i: number) =>
      padL + (i / Math.max(1, seriesPoints.length - 1)) * cw;
    const getY = (val: number) =>
      padT + ch - (Math.max(0, Math.min(topVal, val)) / Math.max(topVal, 0.01)) * ch;
    const polyPts = seriesPoints
      .map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`)
      .join(' ');

    const formatTick = (n: number) => {
      if (n <= 0) return meta.decimals > 0 ? '0.0' : '0';
      if (topVal >= 1000) {
        return `${(n / 1000).toFixed(1)}K`;
      }
      if (meta.decimals > 0 && !Number.isInteger(Number(n.toFixed(1)))) {
        return n.toFixed(1);
      }
      return String(Math.round(n));
    };

    const xLabels =
      metricRange === '7D'
        ? ['Day 1', 'Day 3', 'Day 5', 'Today']
        : metricRange === '90D'
        ? ['Sep 23', 'Oct 23', 'Nov 22', 'Dec 21']
        : metricRange === '365D'
        ? ['Dec 25', 'Apr 26', 'Aug 26', 'Dec 21']
        : metricRange === 'Dec'
        ? ['Dec 1', 'Dec 8', 'Dec 15', 'Dec 21']
        : metricRange === 'Nov'
        ? ['Nov 1', 'Nov 10', 'Nov 20', 'Nov 30']
        : [analytics.chartStartLabel || 'Nov 24', 'Dec 3', 'Dec 12', analytics.chartEndLabel || 'Dec 21'];

    const rowItems = [...channel.videos]
      .map((v) => {
        const videoVal =
          activeMetricDetail === 'views'
            ? Math.round(v.views * rangeMultiplier)
            : activeMetricDetail === 'watchTime'
            ? Math.max(
                1,
                Math.round(
                  (v.views * (v.isShort ? 0.004 : 0.045)) * rangeMultiplier
                )
              )
            : Math.max(0, Math.round((v.subsGained || v.views * 0.002) * rangeMultiplier));
        return { video: v, value: videoVal };
      })
      .sort((a, b) => b.value - a.value);

    const shareDenominator = Math.max(
      displayedTotal,
      rowItems.reduce((sum, item) => sum + item.value, 0) > 0
        ? Math.max(...rowItems.map((i) => i.value))
        : 1,
      1
    );

    const handleChartPointer = (clientX: number, el: SVGSVGElement) => {
      const rect = el.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * chartW;
      const clamped = Math.max(padL, Math.min(padL + cw, relX));
      const idx = Math.round(((clamped - padL) / cw) * (seriesPoints.length - 1));
      setMetricHoverIdx(Math.max(0, Math.min(seriesPoints.length - 1, idx)));
    };

    const chartAccent = layout.accentColor === '#3ea6ff' ? '#0ea5d9' : layout.accentColor;

    return (
      <div data-theme-surface="analytics" className="space-y-4 pb-6">
        <div className="sticky top-0 z-20 studio-subpage-header -mx-4 px-2 pt-[calc(4px+env(safe-area-inset-top))] pb-2">
          <div className="flex items-center justify-between h-[48px]">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => runSubLoad(() => setActiveMetricDetail(null), 240)}
                className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full shrink-0"
                aria-label="Back to Analytics"
              >
                <ArrowLeft className="w-[22px] h-[22px]" strokeWidth={2} />
              </button>
              <h2 className="studio-subpage-title text-[20px] font-medium tracking-[-0.01em] truncate">
                {meta.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAskStudio?.()}
              aria-label="Ask Studio"
              className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-[21px] h-[21px] fill-current" aria-hidden="true">
                <path d="M12 2.5C12.75 7.7 16.3 11.25 21.5 12C16.3 12.75 12.75 16.3 12 21.5C11.25 16.3 7.7 12.75 2.5 12C7.7 11.25 11.25 7.7 12 2.5Z" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-2 pt-1">
            {(['7D', '28D', '90D', '365D'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => {
                  if (tf === metricRange) return;
                  setMetricHoverIdx(null);
                  runSubLoad(() => setMetricRange(tf), 320);
                }}
                className={`studio-filter-chip px-3.5 py-1.5 rounded-[10px] text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  metricRange === tf ? 'is-active' : ''
                }`}
              >
                {tf}
              </button>
            ))}
            <span className="studio-pill-divider w-[1px] h-6 mx-0.5 shrink-0" />
            {(['Dec', 'Nov'] as const).map((mo) => (
              <button
                key={mo}
                type="button"
                onClick={() => {
                  if (mo === metricRange) return;
                  setMetricHoverIdx(null);
                  runSubLoad(() => setMetricRange(mo), 320);
                }}
                className={`studio-filter-chip px-3.5 py-1.5 rounded-[10px] text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  metricRange === mo ? 'is-active' : ''
                }`}
              >
                {mo}
              </button>
            ))}
          </div>
        </div>

        {isSubLoading ? (
          <div className="flex items-center justify-center min-h-[58vh]">
            <svg viewBox="0 0 24 24" className="studio-view-spinner w-9 h-9 animate-spin" aria-label="Loading">
              <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="40 20" />
            </svg>
          </div>
        ) : (
          <div className="space-y-6 pt-1">
            <div className="relative select-none touch-pan-y">
              {metricHoverIdx !== null && (
                <div className="studio-chart-tooltip absolute -top-5 right-1 text-[11px] px-2 py-0.5 rounded-md border shadow-sm tabular-nums z-10 pointer-events-none">
                  <span className="font-semibold" style={{ color: chartAccent }}>
                    {meta.decimals > 0
                      ? seriesPoints[metricHoverIdx].toFixed(1)
                      : formatStudioNumber(Math.round(seriesPoints[metricHoverIdx]), layout.numberSystem)}
                  </span>
                </div>
              )}
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full overflow-visible"
                onMouseMove={(e) => handleChartPointer(e.clientX, e.currentTarget)}
                onMouseLeave={() => setMetricHoverIdx(null)}
                onTouchMove={(e) => {
                  if (e.touches[0]) handleChartPointer(e.touches[0].clientX, e.currentTarget);
                }}
                onTouchEnd={() => setMetricHoverIdx(null)}
              >
                {yTicks.map((t, i) => (
                  <g key={i}>
                    <line
                      x1={padL}
                      y1={getY(t)}
                      x2={chartW - padR}
                      y2={getY(t)}
                      className="studio-chart-grid"
                      strokeWidth="0.9"
                    />
                    <text
                      x={padL - 8}
                      y={getY(t) + 3.5}
                      textAnchor="end"
                      fontSize="10.5"
                      className="studio-chart-axis tabular-nums"
                    >
                      {formatTick(t)}
                    </text>
                  </g>
                ))}

                <polyline
                  points={polyPts}
                  fill="none"
                  stroke={chartAccent}
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {metricHoverIdx !== null && (
                  <g>
                    <line
                      x1={getX(metricHoverIdx)}
                      y1={padT}
                      x2={getX(metricHoverIdx)}
                      y2={padT + ch}
                      className="studio-chart-cursor"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={getX(metricHoverIdx)}
                      cy={getY(seriesPoints[metricHoverIdx])}
                      r="3.8"
                      fill={chartAccent}
                      className="studio-chart-dot-stroke"
                      strokeWidth="1.8"
                    />
                  </g>
                )}

                {xLabels.map((lbl, idx) => {
                  const ratio = idx / (xLabels.length - 1);
                  const anchor = idx === 0 ? 'start' : idx === xLabels.length - 1 ? 'end' : 'middle';
                  return (
                    <text
                      key={lbl + idx}
                      x={padL + ratio * cw}
                      y={chartH - 4}
                      textAnchor={anchor}
                      fontSize="10.5"
                      className="studio-chart-axis"
                    >
                      {lbl}
                    </text>
                  );
                })}
              </svg>
            </div>

            <div className="space-y-2 pb-5 border-b border-[#e5e5e5]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: chartAccent }}
                  />
                  <span className="text-[16px] font-semibold text-[#0f0f0f] truncate">
                    {meta.label}
                  </span>
                </div>
                <span className="text-[16.5px] font-semibold text-[#0f0f0f] tabular-nums shrink-0">
                  {formattedTotal}
                </span>
              </div>
              {meta.comparisonText && (
                <div className="pl-5 text-[13.5px] font-medium text-[#0f7d18]">
                  {meta.comparisonText}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h3 className="text-[18px] font-bold text-[#0f0f0f] tracking-tight">
                Top content
              </h3>
              {rowItems.length === 0 ? (
                <div className="studio-muted-card rounded-xl p-5 text-center text-[13px]">
                  No content available yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {rowItems.slice(0, 8).map(({ video: v, value }) => {
                    const barPct = Math.max(
                      3,
                      Math.min(100, (value / shareDenominator) * 100)
                    );
                    const valueText =
                      activeMetricDetail === 'views'
                        ? formatStudioNumber(value, layout.numberSystem)
                        : value.toLocaleString(
                            layout.numberSystem === 'indian' ? 'en-IN' : 'en-US'
                          );
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVideo(v)}
                        className="w-full text-left flex items-center gap-3 hover:bg-[#f7f7f7] rounded-lg p-1 -mx-1 transition-colors"
                      >
                        <VideoThumbnail
                          src={v.thumbnail}
                          title={v.title}
                          palette={v.thumbnailPalette}
                          isShort={v.isShort}
                          size="xs"
                          className="!w-[42px] !h-[54px] !rounded-[6px] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[15px] text-[#0f0f0f] truncate">
                              {v.title}
                            </span>
                            <span className="text-[15px] font-medium text-[#0f0f0f] tabular-nums shrink-0">
                              {valueText}
                            </span>
                          </div>
                          <div className="mt-2 h-[6px] w-full rounded-full bg-[#f2f2f2] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${barPct}%`,
                                backgroundColor: chartAccent,
                              }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Channel Realtime drill-down matching recording 00:55–01:04
  if (showRealtimeDetail) {
    const is60 = rtWindow === '60 MIN';
    const filteredList = [...channel.videos]
      .filter((v) =>
        rtType === 'All' ? true : rtType === 'Shorts' ? v.isShort : !v.isShort
      )
      .sort((a, b) => b.realtimeViews48h - a.realtimeViews48h);
    const baseTotal =
      rtType === 'All'
        ? analytics.realtimeViews48h
        : filteredList.reduce((acc, v) => acc + v.realtimeViews48h, 0);
    const displayedTotal = is60
      ? Math.max(0, Math.round(baseTotal * 0.015))
      : baseTotal;
    const rawBars = is60
      ? [0, 0, 1, 0, 2, 0, 1, 0, 0, 3, 1, 0, 0, 2, 0, 1, 0, 4, 2, 1, 0, 2, 5, 1, 3, 0, 2, 1]
      : analytics.realtime48hBars;
    const scaledBars = buildRealtimeBars(
      is60 ? rawBars : analytics.realtime48hBars,
      displayedTotal,
      is60 ? 28 : 48
    );

    return (
      <div data-theme-surface="analytics" className="space-y-4 pb-6">
        <div className="sticky top-0 z-20 studio-subpage-header -mx-4 px-2 pt-[calc(4px+env(safe-area-inset-top))] pb-2">
          <div className="flex items-center justify-between h-[48px]">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => runSubLoad(() => setShowRealtimeDetail(false), 260)}
                className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full shrink-0"
                aria-label="Back to Analytics"
              >
                <ArrowLeft className="w-[22px] h-[22px]" strokeWidth={2} />
              </button>
              <h2 className="studio-subpage-title text-[20px] font-medium tracking-[-0.01em] truncate">
                Realtime
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAskStudio?.()}
              aria-label="Ask Studio"
              className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-[21px] h-[21px] fill-current" aria-hidden="true">
                <path d="M12 2.5C12.75 7.7 16.3 11.25 21.5 12C16.3 12.75 12.75 16.3 12 21.5C11.25 16.3 7.7 12.75 2.5 12C7.7 11.25 11.25 7.7 12 2.5Z" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-2 pt-1">
            {(['60 MIN', '48 HRS'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  if (w === rtWindow) return;
                  runSubLoad(() => setRtWindow(w), 360);
                }}
                className={`studio-filter-chip px-3.5 py-1.5 rounded-[10px] text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  rtWindow === w ? 'is-active' : ''
                }`}
              >
                {w}
              </button>
            ))}
            <span className="studio-pill-divider w-[1px] h-6 mx-0.5 shrink-0" />
            {(['All', 'Videos', 'Shorts'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  if (t === rtType) return;
                  runSubLoad(() => setRtType(t), 360);
                }}
                className={`studio-filter-chip px-3.5 py-1.5 rounded-[10px] text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  rtType === t ? 'is-active' : ''
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {isSubLoading ? (
          <div role="status" aria-label="Loading realtime" className="min-h-[360px] flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="studio-view-spinner w-[36px] h-[36px] animate-spin" aria-hidden="true">
              <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="68 28" />
            </svg>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="text-center pt-1">
              <div className="text-[28px] font-bold text-[#0f0f0f] tabular-nums leading-none">
                {displayedTotal.toLocaleString()}
              </div>
              <div className="text-[13px] text-[#606060] mt-1">Views</div>
            </div>

            <RealtimeAxisBarChart
              bars={scaledBars}
              startLabel={is60 ? '60 minutes ago' : '48 hours ago'}
              endLabel="Now"
              color={layout.accentColor}
              numberSystem={layout.numberSystem}
            />

            <div className="space-y-3 pt-2 border-t border-[#e5e5e5]">
              <h3 className="text-[17px] font-bold text-[#0f0f0f] tracking-tight">
                Top videos
              </h3>
              {filteredList.length === 0 ? (
                <div className="studio-muted-card rounded-xl p-5 text-center text-[13px]">
                  No items in this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredList.slice(0, 8).map((v) => {
                    const rowViews = is60
                      ? Math.max(0, Math.round(v.realtimeViews48h * 0.015))
                      : v.realtimeViews48h;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVideo(v)}
                        className="w-full text-left flex items-center gap-3 hover:bg-[#f7f7f7] rounded-lg p-1 -mx-1 transition-colors"
                      >
                        <VideoThumbnail
                          src={v.thumbnail}
                          title={v.title}
                          palette={v.thumbnailPalette}
                          isShort={v.isShort}
                          size="xs"
                          className="!w-[40px] !h-[52px] !rounded-[6px] shrink-0"
                        />
                        <div className="text-[14px] text-[#0f0f0f] truncate flex-1">
                          {v.title}
                        </div>
                        <div className="text-[14px] font-semibold text-[#0f0f0f] tabular-nums shrink-0 text-right">
                          {formatStudioNumber(rowViews, layout.numberSystem)}
                        </div>
                        <div className="flex items-end gap-[1.5px] h-4 w-12 shrink-0 border-b border-[#e5e5e5]">
                          {[2, 5, 1, 8, 3, 6, 2, 4, 1, 3].map((h, idx) => (
                            <span
                              key={idx}
                              className="flex-1 rounded-t-[1px]"
                              style={{
                                height: `${Math.min(100, h * 11)}%`,
                                backgroundColor: layout.accentColor,
                                opacity: rowViews > 0 ? 0.9 : 0.2,
                              }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Top content full-screen drill-down
  if (showTopContentDetail) {
    const maxViews = Math.max(
      ...topVideos.map((v) => Math.round(v.views * periodMultiplier)),
      1
    );
    return (
      <div data-theme-surface="analytics" className="space-y-3 pb-6">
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
                role="button"
                tabIndex={0}
                onClick={() => {
                  setOverviewDot(idx);
                  if (card.id === 'views' || card.id === 'watchTime' || card.id === 'subs') {
                    setMetricRange('28D');
                    setMetricHoverIdx(null);
                    runSubLoad(() => setActiveMetricDetail(card.id as 'views' | 'watchTime' | 'subs'), 320);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setOverviewDot(idx);
                    if (card.id === 'views' || card.id === 'watchTime' || card.id === 'subs') {
                      setMetricRange('28D');
                      setMetricHoverIdx(null);
                      runSubLoad(() => setActiveMetricDetail(card.id as 'views' | 'watchTime' | 'subs'), 320);
                    }
                  }
                }}
                className={`min-w-[86%] sm:min-w-[46%] lg:min-w-[32%] snap-start bg-white rounded-xl ${cardPad} border border-[#e5e5e5] cursor-pointer active:opacity-90 transition-opacity`}
              >
                <div>
                  <div className="text-[12.5px] text-[#606060]">
                    {card.label}
                  </div>
                  <div className="text-[22px] font-bold text-[#0f0f0f] tabular-nums mt-0.5 tracking-tight">
{card.value}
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
                    height={148}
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
                  overviewDot === idx ? 'bg-[#0f0f0f]' : 'bg-[#d5d5d5]'
                }`}
              />
            ))}
          </div>
        </div>
      );
    }

    if (widgetId === 'recapBanner') {
      return (
        <button
          key="recapBanner"
          type="button"
          className="w-full min-h-[88px] bg-white hover:bg-[#fafafa] rounded-2xl px-4 py-4 border border-[#e5e5e5] shadow-[0_2px_8px_rgba(0,0,0,0.07)] flex items-center justify-between gap-3 text-left transition-colors"
        >
          <span className="text-[15px] font-semibold text-[#0f0f0f]">
            Your weekly recap is here
          </span>
          <span className="w-12 h-12 flex items-center justify-center shrink-0 text-[#a855f7]">
            <Calendar className="w-11 h-11" strokeWidth={1.8} />
          </span>
        </button>
      );
    }

    if (widgetId === 'topContent') {
      return (
        <div
          key="topContent"
          className={`bg-white rounded-xl ${cardPad} border border-[#e5e5e5]`}
        >
          <button
            type="button"
            onClick={() => setShowTopContentDetail(true)}
            className="w-full text-left mb-3 group"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15.5px] font-bold text-[#0f0f0f]">
                Top content
              </h3>
              <span className="text-[11.5px] text-[#3ea6ff] group-hover:underline">
                See all
              </span>
            </div>
            <div className="text-[12px] text-[#606060] mt-0.5">
              Views · {analytics.dateRangeLabel}
            </div>
          </button>

          <div className="space-y-2.5">
            {topVideos.slice(0, 5).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="w-full text-left flex items-center gap-2.5 hover:bg-[#f7f7f7] rounded-lg p-1 -mx-1 transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  isShort={v.isShort}
                  size="xs"
                />
                <div className="text-[13px] text-[#0f0f0f] truncate flex-1">
                  {v.title}
                </div>
                <div className="text-[13px] font-medium text-[#0f0f0f] tabular-nums shrink-0 pl-2">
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
          onClick={() => runSubLoad(() => setShowRealtimeDetail(true), 380)}
          className={`bg-white rounded-xl ${cardPad} border border-[#e5e5e5] cursor-pointer active:scale-[0.99] transition-transform`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[15.5px] font-bold text-[#0f0f0f]">
                Real time
              </h3>
              <div className="text-[22px] font-bold text-[#0f0f0f] tabular-nums mt-0.5">
                {formatStudioNumber(analytics.realtimeViews48h, layout.numberSystem)}
              </div>
              <div className="text-[12px] text-[#606060]">Views · 48 hours</div>
            </div>
            <div className="w-[54%] pt-2">
              <RealtimeBarChart
                bars={buildRealtimeBars(
                  analytics.realtime48hBars,
                  analytics.realtimeViews48h,
                  48
                )}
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
                className="w-full text-left flex items-center gap-2.5 hover:bg-[#f7f7f7] rounded-lg p-1 -mx-1 transition-colors"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  isShort={v.isShort}
                  size="xs"
                />
                <div className="text-[13px] text-[#0f0f0f] truncate flex-1">
                  {v.title}
                </div>
                <div className="text-[13px] font-medium text-[#0f0f0f] tabular-nums shrink-0 w-9 text-right">
                  {formatStudioNumber(v.realtimeViews48h, layout.numberSystem)}
                </div>
                {/* Mini spark bars matching 0:24 */}
                <div className="flex items-end gap-[1.5px] h-4 w-11 shrink-0 border-b border-[#e5e5e5]">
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
    <div data-theme-surface="analytics" className="space-y-3.5 pb-4">
      {/* Sub-navigation bar: stays pinned while only the top Studio header scrolls away */}
      <div className="sticky top-0 z-20 studio-subpage-header flex items-center gap-5 border-b border-[#e5e5e5] -mx-4 px-4 lg:-mx-6 lg:px-6 -mt-2 pt-[calc(10px+env(safe-area-inset-top))] overflow-x-auto no-scrollbar">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id === activeSubTab) return;
              runSubLoad(() => setSubTab(tab.id), 340);
            }}
            className={`pb-2.5 text-[13.5px] font-medium whitespace-nowrap relative transition-colors ${
              activeSubTab === tab.id
                ? 'text-[#0f0f0f]'
                : 'text-[#606060] hover:text-[#0f0f0f]'
            }`}
          >
            {tab.label}
            {activeSubTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0f0f0f] rounded-full" />
            )}
          </button>
        ))}
      </div>

      {isSubLoading && (
        <div role="status" aria-label="Loading analytics tab" className="min-h-[340px] flex items-center justify-center">
          <svg viewBox="0 0 40 40" className="studio-view-spinner w-[38px] h-[38px] animate-spin" aria-hidden="true">
            <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="68 28" />
          </svg>
        </div>
      )}

      {/* OVERVIEW */}
      {!isSubLoading && activeSubTab === 'overview' && (
        <div className="space-y-3.5">
          {layout.analyticsOrder.map((wId) => renderOverviewWidget(wId))}
        </div>
      )}

      {/* CONTENT */}
      {!isSubLoading && activeSubTab === 'content' && (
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
      {!isSubLoading && activeSubTab === 'audience' && (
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

          {/* Top geographies is always visible, independent of optional demographics setting */}
          <div className={`bg-[#1f1f1f] rounded-xl ${cardPad} border border-white/[0.05]`}>
            <div className="text-[15.5px] font-bold text-[#f1f1f1]">Top geographies</div>
            <div className="text-[12px] text-[#aaaaaa] mt-0.5 mb-3">Views · {analytics.dateRangeLabel}</div>
            <div className="space-y-3">
              {(analytics.topGeographies ?? []).map((g) => (
                <div key={g.label}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="text-[#e5e5e5]">{g.label}</span>
                    <span className="font-semibold text-white tabular-nums">{g.percent.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#2e2e2e] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, g.percent)}%`, backgroundColor: layout.purpleAccent }} />
                  </div>
                </div>
              ))}
              {(!analytics.topGeographies || analytics.topGeographies.length === 0) && (
                <div className="text-[12px] text-[#aaaaaa]">Geography data is not available yet.</div>
              )}
            </div>
          </div>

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
      {!isSubLoading && activeSubTab === 'revenue' && channel.mode === 'monetized' && (() => {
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
      {!isSubLoading && activeSubTab === 'trends' && (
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
