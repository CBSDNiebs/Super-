import React, { useMemo, useRef, useState } from 'react';
import { odeDistrictData, type RateValue } from '../data/odeDistrictData';
import type {
  AppearanceSettings,
  KpiIndicator,
  PeerSeries,
  ViewMode,
} from '../types/dashboard';
import { formatRate, interpolateResultColor } from '../utils/calculations';

interface TrendChartSvgProps {
  indicator: KpiIndicator;
  years: string[];
  districtId: string;
  districtShortName: string;
  viewMode: ViewMode;
  peer: PeerSeries | null;
  statewideHighlightId: string;
  appearance: AppearanceSettings;
  isEditMode: boolean;
  compact: boolean;
  activeYearIndex: number | null;
  onSelectYearIndex?: (yearIndex: number) => void;
  onChangeValue?: (yearIndex: number, value: number | null) => void;
}

interface StatewideTrace {
  id: string;
  name: string;
  rates: RateValue[];
  points: Array<{ x: number; y: number; year: number; rate: number } | null>;
}

export const TrendChartSvg: React.FC<TrendChartSvgProps> = ({
  indicator,
  years,
  districtId,
  districtShortName,
  viewMode,
  peer,
  statewideHighlightId,
  appearance,
  isEditMode,
  compact,
  activeYearIndex,
  onSelectYearIndex,
  onChangeValue,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingYear, setDraggingYear] = useState<number | null>(null);
  const [hoverTrace, setHoverTrace] = useState<{
    trace: StatewideTrace;
    point: { x: number; y: number; year: number; rate: number } | null;
  } | null>(null);
  const [pinnedTrace, setPinnedTrace] = useState<{
    trace: StatewideTrace;
    point: { x: number; y: number; year: number; rate: number } | null;
  } | null>(null);

  const count = Math.max(2, years.length);
  const stepX = count <= 4 ? 85 : Math.max(58, Math.floor(255 / (count - 1)));
  const startX = 48;
  const endX = startX + stepX * (count - 1);
  const viewWidth = Math.max(335, endX + 30);
  const viewHeight = peer && viewMode === 'compare' ? 158 : 145;

  const axisX = (i: number) => startX + stepX * i;
  const axisY = (rate: number) => 110 - rate * 0.85;
  const yToRate = (y: number) => {
    const raw = (110 - y) / 0.85;
    const clamped = Math.max(0, Math.min(100, raw));
    return Math.round(clamped * 10) / 10;
  };

  const target = indicator.target;
  const statusWord = indicator.targetStatus === 'Draft' ? 'draft target' : 'target';
  const targetLabel = `Oregon 2029–30 ${statusWord} · ${target.toFixed(1)}%`;
  const gradientId = `perf-grad-${indicator.id}`;

  const gradientStops = useMemo(() => {
    const t = Math.max(0.1, Math.min(99.9, target));
    const samples = [0, t / 3, (2 * t) / 3, t - 0.001, t, 100];
    return samples.map((rate, idx) => ({
      key: idx,
      offset: `${rate}%`,
      color: interpolateResultColor(
        rate,
        target,
        appearance.goal,
        appearance.low
      ),
    }));
  }, [target, appearance.goal, appearance.low]);

  const statewideTraces = useMemo<StatewideTrace[]>(() => {
    if (viewMode !== 'statewide' || indicator.odeIndex === null) return [];
    const odeIdx = indicator.odeIndex;
    const entries = Object.entries(odeDistrictData.districts).map(
      ([id, district]) => {
        const rates: RateValue[] =
          id === districtId
            ? indicator.values
            : years.map((_, yIdx) => district.rates[odeIdx]?.[yIdx] ?? null);
        const points = rates.map((rate, year) =>
          typeof rate === 'number' && Number.isFinite(rate)
            ? { x: axisX(year), y: axisY(rate), year, rate }
            : null
        );
        return {
          id,
          name: id === districtId ? districtShortName : district.name,
          rates,
          points,
        };
      }
    );
    return entries;
  }, [viewMode, indicator.odeIndex, indicator.values, districtId, districtShortName, years]);

  const selectedStatewideTrace = useMemo(() => {
    if (viewMode !== 'statewide' || statewideHighlightId === 'median') return null;
    return statewideTraces.find((t) => t.id === statewideHighlightId) || null;
  }, [viewMode, statewideHighlightId, statewideTraces]);

  const activeStatewideDisplay = pinnedTrace || hoverTrace || (selectedStatewideTrace ? { trace: selectedStatewideTrace, point: null } : null);

  const clientToSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    return new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  };

  const findNearestStatewide = (
    cursorX: number,
    cursorY: number,
    isTouch: boolean
  ): {
    trace: StatewideTrace;
    point: { x: number; y: number; year: number; rate: number } | null;
  } | null => {
    let best = isTouch ? 12 : 6;
    let bestResult: {
      trace: StatewideTrace;
      point: { x: number; y: number; year: number; rate: number } | null;
    } | null = null;

    for (const trace of statewideTraces) {
      for (let i = 0; i < trace.points.length; i++) {
        const pt = trace.points[i];
        if (!pt) continue;
        const start = trace.points[i - 1] || pt;
        const dx = pt.x - start.x;
        const dy = pt.y - start.y;
        const denom = dx * dx + dy * dy;
        const t =
          denom > 0
            ? Math.max(
                0,
                Math.min(1, ((cursorX - start.x) * dx + (cursorY - start.y) * dy) / denom)
              )
            : 1;
        const dist = Math.hypot(
          cursorX - start.x - t * dx,
          cursorY - start.y - t * dy
        );
        if (dist <= best) {
          best = dist;
          bestResult = { trace, point: t < 0.5 ? start : pt };
        }
      }
    }
    return bestResult;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isEditMode && draggingYear !== null && onChangeValue) {
      const pt = clientToSvgPoint(e.clientX, e.clientY);
      if (pt) {
        onChangeValue(draggingYear, yToRate(pt.y));
      }
      return;
    }
    if (viewMode === 'statewide' && !pinnedTrace && e.pointerType !== 'touch') {
      const pt = clientToSvgPoint(e.clientX, e.clientY);
      if (pt) {
        setHoverTrace(findNearestStatewide(pt.x, pt.y, false));
      }
    }
  };

  const handlePointerUp = () => {
    if (draggingYear !== null) {
      setDraggingYear(null);
    }
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isEditMode) return;
    if (viewMode !== 'statewide') return;
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (!pt) return;
    const hit = findNearestStatewide(pt.x, pt.y, false);
    if (
      hit &&
      pinnedTrace &&
      pinnedTrace.trace.id === hit.trace.id &&
      pinnedTrace.point?.year === hit.point?.year
    ) {
      setPinnedTrace(null);
    } else {
      setPinnedTrace(hit);
    }
  };

  const allEmpty = indicator.values.every((v) => v === null || !Number.isFinite(v));
  const chartHeightPx = compact ? Math.round(appearance.height * 0.82) : appearance.height;

  const isStatewideBlue = viewMode === 'statewide';

  const readoutText = useMemo(() => {
    if (viewMode !== 'statewide') return '';
    if (!activeStatewideDisplay) {
      if (indicator.odeIndex === null) {
        return 'Local measure — no statewide district comparison series available.';
      }
      return 'Hover or click any Oregon district line to inspect results.';
    }
    const { trace, point } = activeStatewideDisplay;
    if (point) {
      return `${trace.name} · ${years[point.year]} · ${formatRate(point.rate)}`;
    }
    const summary = years
      .map((y, idx) =>
        trace.rates[idx] != null ? `${y} ${formatRate(trace.rates[idx])}` : null
      )
      .filter(Boolean);
    return `${trace.name} · ${summary.join(' · ') || 'District result unavailable'}`;
  }, [viewMode, activeStatewideDisplay, indicator.odeIndex, years]);

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        style={{ height: `${chartHeightPx}px` }}
        className={`w-full block select-none ${
          isEditMode ? 'cursor-crosshair' : viewMode === 'statewide' ? 'cursor-pointer' : ''
        }`}
        role="img"
        aria-label={`${districtShortName}. ${targetLabel}.`}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setDraggingYear(null);
          if (viewMode === 'statewide' && !pinnedTrace) setHoverTrace(null);
        }}
        onClick={handleSvgClick}
      >
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={axisY(0)}
            y2={axisY(100)}
          >
            {gradientStops.map((s) => (
              <stop key={s.key} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
        </defs>

        {/* Target band */}
        <rect
          x="40"
          width={viewWidth - 62}
          y={axisY(100)}
          height={Math.max(0, axisY(target) - axisY(100))}
          fill={appearance.goal}
          fillOpacity={0.13}
        />
        <line
          x1="40"
          x2={viewWidth - 22}
          y1={axisY(target)}
          y2={axisY(target)}
          stroke={appearance.goal}
          strokeWidth={1.25}
          strokeDasharray="4 2"
        />
        <text
          x={viewWidth - 22}
          y="17"
          textAnchor="end"
          fontSize="11"
          fontWeight="600"
          fill="#2b5a3d"
        >
          {targetLabel}
        </text>

        {/* Y-axis guides */}
        {[100, 50, 0].map((rate) => (
          <g key={rate}>
            <text
              x="33"
              y={axisY(rate) + 3.5}
              textAnchor="end"
              fontSize="10.5"
              fill="#55656f"
            >
              {rate}%
            </text>
            <line
              x1="40"
              y1={axisY(rate)}
              x2={viewWidth - 22}
              y2={axisY(rate)}
              stroke="#dde3e5"
              strokeWidth={0.75}
            />
          </g>
        ))}

        {/* Edit Mode interactive column hit zones */}
        {isEditMode &&
          years.map((yr, idx) => {
            const cx = axisX(idx);
            const isSelected = activeYearIndex === idx;
            return (
              <g key={`edit-col-${yr}`}>
                <rect
                  x={cx - stepX / 2.2}
                  y={axisY(100)}
                  width={stepX / 1.1}
                  height={axisY(0) - axisY(100)}
                  fill={isSelected ? '#246799' : 'transparent'}
                  fillOpacity={isSelected ? 0.06 : 0}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectYearIndex?.(idx);
                    if (indicator.values[idx] === null && onChangeValue) {
                      const pt = clientToSvgPoint(e.clientX, e.clientY);
                      if (pt) {
                        onChangeValue(idx, yToRate(pt.y));
                      }
                    }
                  }}
                />
                {isSelected && (
                  <line
                    x1={cx}
                    y1={axisY(100)}
                    x2={cx}
                    y2={axisY(0)}
                    stroke="#246799"
                    strokeOpacity={0.35}
                    strokeWidth={1}
                    strokeDasharray="2 2"
                  />
                )}
              </g>
            );
          })}

        {/* Statewide background traces */}
        {viewMode === 'statewide' && indicator.odeIndex !== null && (
          <g className="pointer-events-none">
            {statewideTraces
              .filter((t) => t.id !== districtId)
              .map((trace) => (
                <g key={trace.id} stroke="#d5d9dc" strokeWidth={0.7} fill="#d5d9dc">
                  {trace.points.map((pt, i) => {
                    if (!pt) return null;
                    const prev = trace.points[i - 1];
                    return (
                      <React.Fragment key={i}>
                        {prev && (
                          <line x1={prev.x} y1={prev.y} x2={pt.x} y2={pt.y} />
                        )}
                        <circle cx={pt.x} cy={pt.y} r={1.3} />
                      </React.Fragment>
                    );
                  })}
                </g>
              ))}

            {activeStatewideDisplay &&
              activeStatewideDisplay.trace.id !== districtId && (
                <g stroke="#4b5563" strokeWidth={1.8} fill="#4b5563">
                  {activeStatewideDisplay.trace.points.map((pt, i) => {
                    if (!pt) return null;
                    const prev = activeStatewideDisplay.trace.points[i - 1];
                    return (
                      <React.Fragment key={i}>
                        {prev && (
                          <line x1={prev.x} y1={prev.y} x2={pt.x} y2={pt.y} />
                        )}
                        <circle cx={pt.x} cy={pt.y} r={2.2} />
                      </React.Fragment>
                    );
                  })}
                </g>
              )}
          </g>
        )}

        {/* Peer comparison overlay */}
        {viewMode === 'compare' && peer && (
          <g>
            {peer.rates.map((rate, i) => {
              if (typeof rate !== 'number' || !Number.isFinite(rate)) return null;
              const cx = axisX(i);
              const cy = axisY(rate);
              const prev = peer.rates[i - 1];
              const hasPrev = typeof prev === 'number' && Number.isFinite(prev);
              return (
                <g key={`peer-${i}`}>
                  {hasPrev && (
                    <line
                      x1={axisX(i - 1)}
                      y1={axisY(prev)}
                      x2={cx}
                      y2={cy}
                      stroke="#275b98"
                      strokeWidth={1.6}
                      strokeDasharray="2 3"
                    />
                  )}
                  <path
                    d={`M${cx},${cy - 4}l4,4 -4,4 -4,-4z`}
                    fill="#ffffff"
                    stroke="#275b98"
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}
            {years.map((_, i) => (
              <text
                key={`peer-lbl-${i}`}
                x={axisX(i)}
                y="151"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#275b98"
              >
                {formatRate(peer.rates[i])}
              </text>
            ))}
          </g>
        )}

        {/* Primary district trend line */}
        {indicator.values.map((rate, i) => {
          if (rate === null || !Number.isFinite(rate)) return null;
          const prev = i > 0 ? indicator.values[i - 1] : null;
          const hasPrev = prev !== null && Number.isFinite(prev);
          const cx = axisX(i);
          const cy = axisY(rate);
          const dotColor = isStatewideBlue
            ? '#0877ff'
            : interpolateResultColor(rate, target, appearance.goal, appearance.low);

          return (
            <g key={`pt-${i}`}>
              {hasPrev && (
                <line
                  x1={axisX(i - 1)}
                  y1={axisY(prev)}
                  x2={cx}
                  y2={cy}
                  stroke={isStatewideBlue ? '#0877ff' : `url(#${gradientId})`}
                  strokeWidth={isStatewideBlue ? 2.6 : appearance.weight}
                  strokeLinecap="round"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isEditMode ? 5.5 : 4}
                fill={dotColor}
                stroke={isEditMode ? '#ffffff' : 'none'}
                strokeWidth={isEditMode ? 1.5 : 0}
                className={isEditMode ? 'cursor-ns-resize' : undefined}
                onPointerDown={(e) => {
                  if (!isEditMode) return;
                  e.stopPropagation();
                  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                  onSelectYearIndex?.(i);
                  setDraggingYear(i);
                }}
              />
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="700"
                fill={isStatewideBlue ? '#0063d8' : '#184969'}
                style={
                  isStatewideBlue
                    ? { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: '2.5px' }
                    : undefined
                }
              >
                {rate.toFixed(1)}%
              </text>
            </g>
          );
        })}

        {/* Empty state text */}
        {allEmpty && (
          <text
            x={viewWidth / 2}
            y="62"
            textAnchor="middle"
            fontSize="12"
            fill="#6c777c"
          >
            {isEditMode
              ? 'Click chart or enter values below to add results'
              : 'Awaiting district results'}
          </text>
        )}

        {/* X-axis year labels */}
        {years.map((year, i) => (
          <text
            key={`yr-${i}`}
            x={axisX(i)}
            y="133"
            textAnchor="middle"
            fontSize="11"
            fontWeight={activeYearIndex === i && isEditMode ? '700' : '500'}
            fill={activeYearIndex === i && isEditMode ? '#246799' : '#51626e'}
          >
            {year}
          </text>
        ))}
      </svg>

      {viewMode === 'statewide' && (
        <div className="mt-1.5 min-h-[1.5em] text-xs text-slate-600 tabular-nums">
          {readoutText}
        </div>
      )}
    </div>
  );
};
