import React, { useState, useRef } from 'react';
import { NumberSystem } from '../types/studio';
import { formatStudioNumber } from '../utils/format';

interface StudioLineChartProps {
  data: number[];
  color?: string;
  startLabel?: string;
  endLabel?: string;
  numberSystem?: NumberSystem;
  styleMode?: 'line' | 'area';
  showGrid?: boolean;
  height?: number;
  valuePrefix?: string;
  valueSuffix?: string;
}

function niceTopMultipleOf3(rawTop: number, isCurrency = false): number {
  if (isCurrency) {
    if (rawTop <= 0.3) return 0.3;
    if (rawTop < 3) return Number((Math.ceil(rawTop / 0.3) * 0.3).toFixed(2));
    if (rawTop < 15) return Math.ceil(rawTop / 3) * 3;
    const step = Math.pow(10, Math.floor(Math.log10(rawTop / 3)));
    return Math.ceil(rawTop / (step * 3)) * (step * 3);
  }
  if (rawTop <= 3) return 3;
  if (rawTop < 30) return Math.ceil(rawTop / 3) * 3;
  const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(rawTop)) - 1));
  const candidates = [1, 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3, 3.6, 4.2, 4.5, 4.8, 5.4, 6, 6.6, 7.2, 7.5, 8.4, 9, 9.6, 10.5, 12];
  const normalized = rawTop / (mag * 10);
  const picked = candidates.find((c) => c >= normalized * 0.995) ?? Math.ceil(normalized / 0.3) * 0.3;
  return Math.max(3, Math.round(picked * mag * 10));
}

function buildSmoothPath(pts: { x: number; y: number }[], maxY: number, minY: number): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.max(minY, Math.min(maxY, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.max(minY, Math.min(maxY, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const StudioLineChart: React.FC<StudioLineChartProps> = ({
  data,
  color = '#29b6f6',
  startLabel = '6 Nov',
  endLabel = '3 Dec',
  numberSystem = 'indian',
  styleMode = 'line',
  showGrid = true,
  height = 112,
  valuePrefix = '',
  valueSuffix = '',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const safeData = data.length >= 2 ? data : [0, 0];
  const rawMax = Math.max(...safeData, valuePrefix ? 0.3 : 1);
  const maxVal = niceTopMultipleOf3(rawMax, Boolean(valuePrefix));
  const minVal = 0;
  const range = Math.max(maxVal - minVal, 0.01);

  const width = 320;
  const padLeft = 44;
  const padRight = 8;
  const padTop = 10;
  const padBottom = 20;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const getX = (i: number) => padLeft + (i / (safeData.length - 1)) * chartW;
  const getY = (val: number) =>
    padTop + chartH - ((Math.max(0, val) - minVal) / range) * chartH;

  const pts = safeData.map((v, i) => ({ x: getX(i), y: getY(v) }));
  const linePath = buildSmoothPath(pts, padTop + chartH, padTop);
  const areaPath = `${linePath} L ${(padLeft + chartW).toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${padLeft} ${(padTop + chartH).toFixed(1)} Z`;

  const yTicks = [maxVal, (maxVal * 2) / 3, maxVal / 3, 0];

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(padLeft + chartW, relX));
    const idx = Math.round(((clamped - padLeft) / chartW) * (safeData.length - 1));
    setHoverIdx(Math.max(0, Math.min(safeData.length - 1, idx)));
  };

  const formatTick = (n: number) => {
    if (n <= 0) return valuePrefix ? `${valuePrefix}0` : '0';
    if (valuePrefix) {
      return `${valuePrefix}${n >= 100 ? Math.round(n) : n.toFixed(n >= 10 ? 0 : 1)}`;
    }
    if (maxVal < 100) return String(Math.round(n));
    return formatStudioNumber(Math.round(n), numberSystem);
  };

  const gradientId = `grad-${color.replace('#', '')}-${height}`;

  return (
    <div className="relative select-none touch-pan-y">
      {hoverIdx !== null && (
        <div
          className="studio-chart-tooltip absolute -top-6 right-1 text-[11px] shadow-sm px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10 border"
        >
          Day {hoverIdx + 1}:{' '}
          <span className="font-semibold" style={{ color }}>
            {valuePrefix}
            {valuePrefix
              ? safeData[hoverIdx].toFixed(2)
              : formatStudioNumber(safeData[hoverIdx], numberSystem)}
            {valueSuffix}
          </span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        onMouseMove={(e) => handlePointer(e.clientX)}
        onMouseLeave={() => setHoverIdx(null)}
        onTouchMove={(e) => {
          if (e.touches[0]) handlePointer(e.touches[0].clientX);
        }}
        onTouchEnd={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((t, i) => {
          const y = getY(t);
          return (
            <g key={i}>
              {showGrid && (
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="studio-chart-grid"
                  strokeWidth="0.85"
                />
              )}
              <text
                x={padLeft - 7}
                y={y + 3.2}
                textAnchor="end"
                fontSize="9.5"
                className="studio-chart-axis tabular-nums"
              >
                {formatTick(t)}
              </text>
            </g>
          );
        })}

        {styleMode === 'area' && (
          <path d={areaPath} fill={`url(#${gradientId})`} />
        )}

        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.1"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={padTop + chartH}
              className="studio-chart-cursor"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(safeData[hoverIdx])}
              r="3.8"
              fill={color}
              className="studio-chart-dot-stroke"
              strokeWidth="1.8"
            />
          </g>
        )}

        <text x={padLeft} y={height - 3} fontSize="9.5" className="studio-chart-axis">
          {startLabel}
        </text>
        <text
          x={width - padRight}
          y={height - 3}
          fontSize="9.5"
          textAnchor="end"
          className="studio-chart-axis"
        >
          {endLabel}
        </text>
      </svg>
    </div>
  );
};

interface RealtimeBarChartProps {
  bars: number[];
  color?: string;
}

export const RealtimeBarChart: React.FC<RealtimeBarChartProps> = ({
  bars,
  color = '#3ea6ff',
}) => {
  const [activeBar, setActiveBar] = useState<number | null>(null);
  const safeBars = bars.length ? bars : Array(48).fill(0);
  const maxVal = Math.max(...safeBars, 1);

  return (
    <div className="relative">
      {activeBar !== null && (
        <div className="studio-chart-tooltip absolute -top-6 right-0 text-[10px] px-2 py-0.5 rounded tabular-nums border shadow-sm">
          {48 - activeBar}h ago · <span style={{ color }}>{safeBars[activeBar]} views</span>
        </div>
      )}
      <div
        className="studio-chart-baseline flex items-end gap-[2px] h-14 border-b pt-2"
        onMouseLeave={() => setActiveBar(null)}
      >
        {safeBars.map((val, idx) => {
          const pct = val > 0 ? Math.max(8, (val / maxVal) * 100) : 2;
          return (
            <button
              key={idx}
              type="button"
              aria-label={`Hour ${idx + 1}: ${val} views`}
              onMouseEnter={() => setActiveBar(idx)}
              onClick={() => setActiveBar(idx)}
              className="flex-1 h-full flex items-end group focus:outline-none"
            >
              <span
                className={`w-full rounded-t-[1px] transition-opacity ${val > 0 ? '' : 'studio-chart-bar-empty'}`}
                style={{
                  height: `${pct}%`,
                  ...(val > 0 ? { backgroundColor: color } : {}),
                  opacity: activeBar === null || activeBar === idx ? 1 : 0.45,
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface ViewerHeatmapChartProps {
  matrix: number[][];
  accent?: string;
  onCellClick?: (row: number, col: number) => void;
}

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const TIMES = ['23:59', '5:59', '11:59', '17:59'];

export const ViewerHeatmapChart: React.FC<ViewerHeatmapChartProps> = ({
  matrix,
  accent = '#a78bfa',
  onCellClick,
}) => {
  const opacities = [0.1, 0.25, 0.48, 0.72, 0.96];
  return (
    <div className="w-full">
      <div className="grid grid-cols-[38px_repeat(7,1fr)] gap-1.5 items-center mb-1.5">
        <div />
        {DAYS.map((d, i) => (
          <div key={i} className="text-center text-[11px] text-[#aaaaaa] font-medium">
            {d}
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        {TIMES.map((time, rIdx) => (
          <div
            key={time}
            className="grid grid-cols-[38px_repeat(7,1fr)] gap-1.5 items-center"
          >
            <div className="text-[10px] text-[#888888] tabular-nums">{time}</div>
            {DAYS.map((_, cIdx) => {
              const level = matrix[rIdx]?.[cIdx] ?? 1;
              return (
                <div key={cIdx} className="space-y-[2px]">
                  {[0, 1, 2].map((sub) => {
                    const subLevel = Math.max(
                      0,
                      Math.min(4, level - (sub === 0 ? 1 : 0))
                    );
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => onCellClick?.(rIdx, cIdx)}
                        title={`${DAYS[cIdx]} ${time}`}
                        className="w-full h-[5px] rounded-[1px] block transition-transform active:scale-95"
                        style={{
                          backgroundColor: accent,
                          opacity: opacities[subLevel],
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

interface VideoTypicalBandChartProps {
  views: number;
  typicalMin: number;
  typicalMax: number;
  ageLabel: string;
  color?: string;
  numberSystem?: NumberSystem;
  pattern?: 'viral-spike' | 'steady' | 'late-surge';
  showTypicalBand?: boolean;
  valuePrefix?: string;
}

export const VideoTypicalBandChart: React.FC<VideoTypicalBandChartProps> = ({
  views,
  typicalMin,
  typicalMax,
  ageLabel,
  color = '#29b6f6',
  numberSystem = 'international',
  pattern,
  showTypicalBand = true,
  valuePrefix = '',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const effectivePattern =
    pattern || (views > Math.max(typicalMax, 1) * 1.6 ? 'viral-spike' : 'steady');

  const isCurrency = Boolean(valuePrefix);
  const rawTop = Math.max(showTypicalBand ? typicalMax : 0, views, isCurrency ? 0.3 : 3);
  const topVal = niceTopMultipleOf3(rawTop, isCurrency);

  const w = 310;
  const h = 132;
  const padL = isCurrency ? 46 : 42;
  const padR = 8;
  const padB = 22;
  const padT = 10;
  const cw = w - padL - padR;
  const ch = h - padT - padB;
  const y = (val: number) =>
    padT + ch - (Math.max(0, Math.min(topVal, val)) / Math.max(topVal, 0.01)) * ch;

  // Build 24 cumulative points matching the selected growth curve
  const ratios =
    effectivePattern === 'viral-spike'
      ? [
          0.0, 0.01, 0.015, 0.04, 0.22, 0.42, 0.99, 0.995, 0.998, 1.0, 1.0, 1.0,
          1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0,
        ]
      : effectivePattern === 'late-surge'
      ? [
          0.0, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.18, 0.22,
          0.3, 0.45, 0.68, 0.85, 0.93, 0.96, 0.98, 0.99, 0.995, 1.0, 1.0, 1.0,
        ]
      : [
          0.0, 0.06, 0.14, 0.23, 0.33, 0.42, 0.51, 0.58, 0.65, 0.71, 0.76, 0.81,
          0.85, 0.88, 0.91, 0.93, 0.95, 0.965, 0.975, 0.983, 0.99, 0.994, 0.998,
          1.0,
        ];

  const seriesVals = ratios.map((r) =>
    isCurrency ? Number((views * r).toFixed(2)) : Math.round(views * r)
  );
  const getX = (i: number) => padL + (i / (seriesVals.length - 1)) * cw;

  const pts = seriesVals.map((v, i) => ({ x: getX(i), y: y(v) }));
  const linePath = buildSmoothPath(pts, padT + ch, padT);

  const bandMax = Math.max(typicalMax, topVal * 0.06);
  const bandMin = Math.max(0, Math.min(typicalMin, bandMax * 0.55));
  const bandPoints = [
    `${padL},${y(0)}`,
    `${(padL + cw * 0.12).toFixed(1)},${y(bandMax * 0.4).toFixed(1)}`,
    `${(padL + cw * 0.28).toFixed(1)},${y(bandMax * 0.72).toFixed(1)}`,
    `${(padL + cw * 0.55).toFixed(1)},${y(bandMax * 0.9).toFixed(1)}`,
    `${(padL + cw).toFixed(1)},${y(bandMax).toFixed(1)}`,
    `${(padL + cw).toFixed(1)},${y(bandMin).toFixed(1)}`,
    `${(padL + cw * 0.45).toFixed(1)},${y(bandMin * 0.55).toFixed(1)}`,
    `${padL},${y(0)}`,
  ].join(' ');

  const ticks = [topVal, (topVal * 2) / 3, topVal / 3, 0];

  const formatTickVal = (val: number) => {
    if (isCurrency) {
      if (val <= 0) return `${valuePrefix}0`;
      return `${valuePrefix}${val >= 100 ? Math.round(val) : val.toFixed(val >= 10 ? 0 : 2)}`;
    }
    if (val === 0) return '0';
    if (topVal < 100) return String(Math.round(val));
    return formatStudioNumber(Math.round(val), numberSystem);
  };

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * w;
    const clamped = Math.max(padL, Math.min(padL + cw, relX));
    const idx = Math.round(((clamped - padL) / cw) * (seriesVals.length - 1));
    setHoverIdx(Math.max(0, Math.min(seriesVals.length - 1, idx)));
  };

  return (
    <div className="relative select-none touch-pan-y">
      {hoverIdx !== null && (
        <div className="studio-chart-tooltip absolute -top-6 right-0 border text-[10.5px] px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10 shadow-sm">
          <span className="font-semibold" style={{ color }}>
            {isCurrency
              ? `${valuePrefix}${seriesVals[hoverIdx].toFixed(2)}`
              : formatStudioNumber(seriesVals[hoverIdx], numberSystem)}
          </span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible"
        onMouseMove={(e) => handlePointer(e.clientX)}
        onMouseLeave={() => setHoverIdx(null)}
        onTouchMove={(e) => {
          if (e.touches[0]) handlePointer(e.touches[0].clientX);
        }}
        onTouchEnd={() => setHoverIdx(null)}
      >
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={padL}
              y1={y(t)}
              x2={w - padR}
              y2={y(t)}
              className="studio-chart-grid"
              strokeWidth="0.9"
            />
            <text
              x={padL - 7}
              y={y(t) + 3.5}
              textAnchor="end"
              fontSize="10"
              className="studio-chart-axis tabular-nums"
            >
              {formatTickVal(t)}
            </text>
          </g>
        ))}

        {showTypicalBand && (
          <polygon points={bandPoints} className="studio-chart-band" />
        )}

        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.35"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padT}
              x2={getX(hoverIdx)}
              y2={padT + ch}
              className="studio-chart-cursor"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={y(seriesVals[hoverIdx])}
              r="3.8"
              fill={color}
              className="studio-chart-dot-stroke"
              strokeWidth="1.8"
            />
          </g>
        )}

        <text x={padL} y={h - 3} fontSize="10" className="studio-chart-axis">
          0
        </text>
        <text
          x={w - padR}
          y={h - 3}
          fontSize="10"
          textAnchor="end"
          className="studio-chart-axis"
        >
          {ageLabel}
        </text>
      </svg>
    </div>
  );
};

interface AudienceRetentionChartProps {
  curve: number[];
  durationLabel: string;
  color?: string;
}

function parseDurationSeconds(dur: string): number {
  const parts = dur.split(':').map((p) => Number(p) || 0);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 18;
}

function formatSecondsStamp(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const AudienceRetentionChart: React.FC<AudienceRetentionChartProps> = ({
  curve,
  durationLabel,
  color = '#d84c96',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const safeCurve =
    curve && curve.length >= 2
      ? curve
      : [138, 136, 128, 121, 115, 108, 98, 84, 76, 71, 67, 64, 61, 59, 57, 56, 48, 48];

  const maxVal = Math.max(105, ...safeCurve, 138);
  const w = 310;
  const h = 158;
  const padL = 38;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const cw = w - padL - padR;
  const ch = h - padT - padB;

  const getX = (i: number) => padL + (i / (safeCurve.length - 1)) * cw;
  const getY = (pct: number) =>
    padT + ch - (Math.max(0, pct) / maxVal) * ch;

  // Smooth SVG path using quadratic midpoints
  const pathD = safeCurve.reduce((acc, pct, i) => {
    const x = getX(i);
    const yPos = getY(pct);
    if (i === 0) return `M ${x.toFixed(1)} ${yPos.toFixed(1)}`;
    const prevX = getX(i - 1);
    const prevY = getY(safeCurve[i - 1]);
    const midX = ((prevX + x) / 2).toFixed(1);
    const midY = ((prevY + yPos) / 2).toFixed(1);
    if (i === safeCurve.length - 1) {
      return `${acc} Q ${prevX.toFixed(1)} ${prevY.toFixed(1)}, ${x.toFixed(1)} ${yPos.toFixed(1)}`;
    }
    return `${acc} Q ${prevX.toFixed(1)} ${prevY.toFixed(1)}, ${midX} ${midY}`;
  }, '');

  const ticks = [100, 66, 33, 0];
  const totalSec = parseDurationSeconds(durationLabel);

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * w;
    const clamped = Math.max(padL, Math.min(padL + cw, relX));
    const idx = Math.round(((clamped - padL) / cw) * (safeCurve.length - 1));
    setHoverIdx(Math.max(0, Math.min(safeCurve.length - 1, idx)));
  };

  return (
    <div className="relative select-none touch-pan-y">
      {hoverIdx !== null && (
        <div className="studio-chart-tooltip absolute -top-5 right-0 border text-[10.5px] px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10 shadow-sm">
          {formatSecondsStamp((hoverIdx / (safeCurve.length - 1)) * totalSec)} ·{' '}
          <span className="font-semibold" style={{ color }}>
            {Math.round(safeCurve[hoverIdx])}%
          </span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible"
        onMouseMove={(e) => handlePointer(e.clientX)}
        onMouseLeave={() => setHoverIdx(null)}
        onTouchMove={(e) => {
          if (e.touches[0]) handlePointer(e.touches[0].clientX);
        }}
        onTouchEnd={() => setHoverIdx(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              y1={getY(t)}
              x2={w - padR}
              y2={getY(t)}
              className="studio-chart-grid"
              strokeWidth="0.9"
            />
            <text
              x={padL - 7}
              y={getY(t) + 3.5}
              textAnchor="end"
              fontSize="10"
              className="studio-chart-axis tabular-nums"
            >
              {t}%
            </text>
          </g>
        ))}

        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padT}
              x2={getX(hoverIdx)}
              y2={padT + ch}
              className="studio-chart-cursor"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(safeCurve[hoverIdx])}
              r="3.8"
              fill={color}
              className="studio-chart-dot-stroke"
              strokeWidth="1.8"
            />
          </g>
        )}

        <text x={padL} y={h - 2} fontSize="10" className="studio-chart-axis tabular-nums">
          0:00
        </text>
        <text
          x={w - padR}
          y={h - 2}
          fontSize="10"
          textAnchor="end"
          className="studio-chart-axis tabular-nums"
        >
          {durationLabel}
        </text>
      </svg>
    </div>
  );
};

interface MiniRealtimeBarsProps {
  bars: number[];
  total: number;
  color?: string;
  heightClass?: string;
}

export const MiniRealtimeBars: React.FC<MiniRealtimeBarsProps> = ({
  bars,
  total,
  color = '#29b6f6',
  heightClass = 'h-10',
}) => {
  const safeBars =
    bars && bars.length > 0
      ? bars
      : total > 0
      ? [
          0, 0, 0, 1, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0,
        ]
      : Array(48).fill(0);
  const maxVal = Math.max(...safeBars, 1);

  return (
    <div
      className={`studio-chart-baseline flex items-end gap-[1.5px] ${heightClass} border-b w-full`}
    >
      {safeBars.map((val, idx) => {
        const pct = total > 0 && val > 0 ? Math.max(14, (val / maxVal) * 100) : 0;
        return (
          <div key={idx} className="flex-1 h-full flex items-end">
            {pct > 0 && (
              <span
                className="w-full rounded-t-[1px]"
                style={{
                  height: `${pct}%`,
                  backgroundColor: color,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

const REALTIME_SPIKE_SHAPE_48 = [
  0.19, 0.04, 0.04, 0.04, 0.03, 0.02, 0.02, 0.02, 0.02, 0.02,
  0.02, 0.03, 0.14, 0.03, 0.03, 0.03, 0.03, 0.03, 0.09, 0.07,
  0.16, 0.27, 0.26, 0.42, 0.40, 0.39, 1.00, 0.59, 0.13, 0.09,
  0.08, 0.06, 0.07, 0.11, 0.08, 0.24, 0.10, 0.12, 0.11, 0.10,
  0.23, 0.20, 0.13, 0.15, 0.31, 0.44, 0.29, 0.15,
];

const REALTIME_SPIKE_SHAPE_28 = [
  0.18, 0.08, 0.14, 0.10, 0.22, 0.16, 0.12, 0.26, 0.34, 0.20,
  0.28, 0.42, 0.30, 0.22, 0.38, 0.62, 0.48, 0.36, 0.88, 0.54,
  0.32, 0.40, 0.56, 0.72, 0.46, 0.38, 0.44, 0.26,
];

/**
 * Ensures the realtime bar series matches the displayed total views cleanly.
 * If stored bars are empty, overly sparse/spiky, or far below/above totalViews,
 * scales them to sum accurately to totalViews using a fuller, screenshot-matched
 * activity wave distribution.
 */
export function buildRealtimeBars(
  rawBars: number[],
  totalViews: number,
  targetCount: number
): number[] {
  const safeTotal = Math.max(0, Math.round(totalViews));
  if (safeTotal === 0) return Array(targetCount).fill(0);

  const valid = Array.isArray(rawBars) ? rawBars.map((v) => Math.max(0, Number(v) || 0)) : [];
  const rawSum = valid.reduce((acc, v) => acc + v, 0);
  const maxBar = Math.max(...valid, 0);
  const nonZeroCount = valid.filter((v) => v > 0).length;
  const isTooSparseOrSpiky =
    valid.length >= 10 &&
    (nonZeroCount < valid.length * 0.65 || maxBar > rawSum * 0.22);

  // Use stored bars directly if they already match totalViews and look reasonably full
  if (valid.length >= 2 && rawSum > 0 && !isTooSparseOrSpiky) {
    const ratio = safeTotal / rawSum;
    if (ratio >= 0.45 && ratio <= 2.2 && valid.length === targetCount) {
      return valid.map((v) => Math.round(v * ratio));
    }
    if (safeTotal < 500 && valid.length === targetCount) {
      return valid.map((v) => Math.round(v * ratio));
    }
  }

  // Otherwise generate a realistic viral-spike profile summing to safeTotal
  const template =
    targetCount === 28 ? REALTIME_SPIKE_SHAPE_28 : REALTIME_SPIKE_SHAPE_48;
  const shape =
    template.length === targetCount
      ? template
      : Array.from({ length: targetCount }, (_, i) => {
          const tIdx = Math.min(
            template.length - 1,
            Math.floor((i / Math.max(1, targetCount)) * template.length)
          );
          return template[tIdx];
        });
  const shapeSum = shape.reduce((acc, v) => acc + v, 0) || 1;
  return shape.map((w) => Math.round((w / shapeSum) * safeTotal));
}

function niceRealtimeTop(rawMax: number): number {
  if (rawMax <= 3) return 3;
  if (rawMax <= 30) return Math.ceil(rawMax / 3) * 3;
  if (rawMax <= 300) return Math.ceil(rawMax / 30) * 30;
  if (rawMax <= 900) return Math.ceil(rawMax / 300) * 300;
  if (rawMax <= 3000) return Math.ceil(rawMax / 1500) * 1500; // 1.5K or 3.0K
  if (rawMax <= 6000) return 6000;   // 0, 2.0K, 4.0K, 6.0K
  if (rawMax <= 9000) return 9000;   // 0, 3.0K, 6.0K, 9.0K (exact screenshot match)
  if (rawMax <= 12000) return 12000; // 0, 4.0K, 8.0K, 12.0K
  if (rawMax <= 15000) return 15000; // 0, 5.0K, 10.0K, 15.0K
  if (rawMax <= 18000) return 18000; // 0, 6.0K, 12.0K, 18.0K
  if (rawMax <= 27000) return 27000; // 0, 9.0K, 18.0K, 27.0K
  if (rawMax <= 30000) return 30000; // 0, 10.0K, 20.0K, 30.0K
  if (rawMax <= 45000) return 45000; // 0, 15.0K, 30.0K, 45.0K
  const step = Math.pow(10, Math.floor(Math.log10(rawMax / 3)));
  return Math.ceil(rawMax / (step * 3)) * (step * 3);
}

interface RealtimeAxisBarChartProps {
  bars: number[];
  startLabel: string;
  endLabel?: string;
  color?: string;
  numberSystem?: NumberSystem;
}

export const RealtimeAxisBarChart: React.FC<RealtimeAxisBarChartProps> = ({
  bars,
  startLabel,
  endLabel = 'Now',
  color = '#19b5e6',
  numberSystem = 'international',
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const safeBars = bars.length >= 2 ? bars : Array(48).fill(0);
  const rawMax = Math.max(...safeBars, 3);
  const topVal = niceRealtimeTop(rawMax);

  const width = 320;
  const height = 172;
  const padL = 42;
  const padR = 8;
  const padT = 14;
  const padB = 24;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const yPos = (val: number) =>
    padT + chartH - (Math.max(0, Math.min(topVal, val)) / Math.max(topVal, 1)) * chartH;

  const ticks = [topVal, (topVal * 2) / 3, topVal / 3, 0];
  const slotW = chartW / safeBars.length;
  const barW = Math.max(2, Math.min(4.8, slotW * 0.62));

  const formatTick = (n: number) => {
    if (n <= 0) return '0';
    if (topVal >= 1000) {
      return `${(n / 1000).toFixed(1)}K`;
    }
    return String(Math.round(n));
  };

  return (
    <div className="relative select-none">
      {activeIdx !== null && (
        <div className="studio-chart-tooltip absolute -top-6 right-1 text-[11px] px-2 py-0.5 rounded-md border shadow-sm tabular-nums z-10 pointer-events-none">
          <span className="font-semibold" style={{ color }}>
            {formatStudioNumber(safeBars[activeIdx], numberSystem)}
          </span>{' '}
          views
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        onMouseLeave={() => setActiveIdx(null)}
      >
        {ticks.map((t, i) => {
          const y = yPos(t);
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="studio-chart-grid"
                strokeWidth="0.9"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10.5"
                className="studio-chart-axis tabular-nums"
              >
                {formatTick(t)}
              </text>
            </g>
          );
        })}

        {safeBars.map((val, idx) => {
          if (val <= 0) return null;
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const y = yPos(val);
          const rawH = padT + chartH - y;
          const h = Math.max(1.8, rawH);
          const adjustedY = rawH < 1.8 ? padT + chartH - 1.8 : y;
          return (
            <rect
              key={idx}
              x={x.toFixed(1)}
              y={adjustedY.toFixed(1)}
              width={barW.toFixed(1)}
              height={h.toFixed(1)}
              rx="1.2"
              fill={color}
              opacity={activeIdx === null || activeIdx === idx ? 1 : 0.4}
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              className="cursor-pointer transition-opacity"
            />
          );
        })}

        <text x={padL} y={height - 4} fontSize="10.5" className="studio-chart-axis">
          {startLabel}
        </text>
        <text
          x={width - padR}
          y={height - 4}
          fontSize="10.5"
          textAnchor="end"
          className="studio-chart-axis"
        >
          {endLabel}
        </text>
      </svg>
    </div>
  );
};


