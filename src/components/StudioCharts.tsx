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

export const StudioLineChart: React.FC<StudioLineChartProps> = ({
  data,
  color = '#3ea6ff',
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
  const maxVal = Math.max(...safeData, 1);
  const minVal = Math.min(...safeData, 0);
  const range = Math.max(maxVal - minVal, 1);

  const width = 320;
  const padLeft = 40;
  const padRight = 8;
  const padTop = 10;
  const padBottom = 18;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const getX = (i: number) => padLeft + (i / (safeData.length - 1)) * chartW;
  const getY = (val: number) =>
    padTop + chartH - ((val - minVal) / range) * chartH;

  const points = safeData.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' ');
  const areaPoints = `${padLeft},${padTop + chartH} ${points} ${(padLeft + chartW).toFixed(1)},${padTop + chartH}`;

  const yTicks = [maxVal, minVal + (range * 2) / 3, minVal + range / 3, minVal];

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
    if (valuePrefix) {
      return `${valuePrefix}${n >= 100 ? Math.round(n) : n.toFixed(0)}`;
    }
    return formatStudioNumber(Math.round(n), numberSystem);
  };

  const gradientId = `grad-${color.replace('#', '')}-${height}`;

  return (
    <div className="relative select-none touch-pan-y">
      {hoverIdx !== null && (
        <div
          className="absolute -top-6 right-1 bg-white border border-[#e5e5e5] text-[11px] text-[#0f0f0f] shadow-sm px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10"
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
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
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
                  stroke="#e5e5e5"
                  strokeWidth="0.75"
                />
              )}
              <text
                x={0}
                y={y + 3}
                fill="#888888"
                fontSize="9"
                className="tabular-nums"
              >
                {formatTick(t)}
              </text>
            </g>
          );
        })}

        {styleMode === 'area' && (
          <polygon points={areaPoints} fill={`url(#${gradientId})`} />
        )}

        <polyline
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={padTop + chartH}
              stroke="#777777"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(safeData[hoverIdx])}
              r="3.5"
              fill={color}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </g>
        )}

        <text x={padLeft} y={height - 2} fill="#888888" fontSize="9">
          {startLabel}
        </text>
        <text
          x={width - padRight}
          y={height - 2}
          fill="#888888"
          fontSize="9"
          textAnchor="end"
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
        <div className="absolute -top-6 right-0 bg-white text-[10px] text-[#0f0f0f] px-2 py-0.5 rounded tabular-nums border border-[#e5e5e5] shadow-sm">
          {48 - activeBar}h ago · <span style={{ color }}>{safeBars[activeBar]} views</span>
        </div>
      )}
      <div
        className="flex items-end gap-[2px] h-14 border-b border-[#e5e5e5] pt-2"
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
                className="w-full rounded-t-[1px] transition-opacity"
                style={{
                  height: `${pct}%`,
                  backgroundColor: val > 0 ? color : '#e5e5e5',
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
  const topVal = isCurrency
    ? rawTop >= 10
      ? Math.ceil(rawTop)
      : Number((Math.ceil(rawTop * 10) / 10).toFixed(2))
    : rawTop >= 1000
    ? Math.ceil((rawTop * 1.01) / 100) * 100
    : rawTop >= 100
    ? Math.ceil((rawTop * 1.05) / 10) * 10
    : Math.max(3, Math.ceil(rawTop / 3) * 3);

  const w = 310;
  const h = 122;
  const padL = isCurrency ? 44 : 40;
  const padR = 8;
  const padB = 20;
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
          0.0, 0.08, 0.18, 0.29, 0.4, 0.5, 0.59, 0.67, 0.73, 0.78, 0.82, 0.86,
          0.89, 0.91, 0.93, 0.95, 0.96, 0.97, 0.98, 0.985, 0.99, 0.995, 0.998,
          1.0,
        ];

  const seriesVals = ratios.map((r) =>
    isCurrency ? Number((views * r).toFixed(2)) : Math.round(views * r)
  );
  const getX = (i: number) => padL + (i / (seriesVals.length - 1)) * cw;

  const actualPoints = seriesVals
    .map((v, i) => `${getX(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(' ');

  const bandMax = Math.max(typicalMax, topVal * 0.035);
  const bandMin = Math.max(0, Math.min(typicalMin, bandMax * 0.7));
  const bandPoints = [
    `${padL},${y(0)}`,
    `${(padL + cw * 0.12).toFixed(1)},${y(bandMax * 0.45).toFixed(1)}`,
    `${(padL + cw * 0.28).toFixed(1)},${y(bandMax * 0.75).toFixed(1)}`,
    `${(padL + cw * 0.55).toFixed(1)},${y(bandMax * 0.92).toFixed(1)}`,
    `${(padL + cw).toFixed(1)},${y(bandMax).toFixed(1)}`,
    `${(padL + cw).toFixed(1)},${y(bandMin).toFixed(1)}`,
    `${(padL + cw * 0.4).toFixed(1)},${y(bandMin * 0.5).toFixed(1)}`,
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
        <div className="absolute -top-6 right-0 bg-[#2b2b2b] border border-white/10 text-[10.5px] text-[#f1f1f1] px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10">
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
              stroke="#2e2e2e"
              strokeWidth="0.85"
            />
            <text
              x={0}
              y={y(t) + 3.5}
              fill="#8e8e8e"
              fontSize="10"
              className="tabular-nums"
            >
              {formatTickVal(t)}
            </text>
          </g>
        ))}

        {showTypicalBand && (
          <polygon points={bandPoints} fill="#666666" fillOpacity="0.45" />
        )}

        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={actualPoints}
        />

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padT}
              x2={getX(hoverIdx)}
              y2={padT + ch}
              stroke="#ffffff"
              strokeOpacity="0.3"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={y(seriesVals[hoverIdx])}
              r="3.5"
              fill={color}
              stroke="#181818"
              strokeWidth="1.5"
            />
          </g>
        )}

        <text x={padL} y={h - 2} fill="#8e8e8e" fontSize="10">
          0
        </text>
        <text
          x={w - padR}
          y={h - 2}
          fill="#8e8e8e"
          fontSize="10"
          textAnchor="end"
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
        <div className="absolute -top-5 right-0 bg-[#2b2b2b] border border-white/10 text-[10.5px] text-[#f1f1f1] px-2 py-0.5 rounded-md tabular-nums pointer-events-none z-10">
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
              stroke="#2e2e2e"
              strokeWidth="0.85"
            />
            <text
              x={0}
              y={getY(t) + 3.5}
              fill="#8e8e8e"
              fontSize="10"
              className="tabular-nums"
            >
              {t}%
            </text>
          </g>
        ))}

        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.2"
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
              stroke="#ffffff"
              strokeOpacity="0.3"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(safeCurve[hoverIdx])}
              r="3.5"
              fill={color}
              stroke="#181818"
              strokeWidth="1.5"
            />
          </g>
        )}

        <text x={padL} y={h - 2} fill="#8e8e8e" fontSize="10" className="tabular-nums">
          0:00
        </text>
        <text
          x={w - padR}
          y={h - 2}
          fill="#8e8e8e"
          fontSize="10"
          textAnchor="end"
          className="tabular-nums"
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
      className={`flex items-end gap-[1.5px] ${heightClass} border-b border-[#3a3a3a] w-full`}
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

