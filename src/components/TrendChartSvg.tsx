import React, { useMemo, useRef, useState } from 'react';
import { odeDistrictData, type RateValue } from '../data/odeDistrictData';
import type {
  AppearanceSettings,
  KpiIndicator,
  PeerSeries,
  ViewMode,
} from '../types/dashboard';
import {
  formatRate,
  interpolateResultColor,
  lightenResultColor,
} from '../utils/calculations';

interface TrendChartSvgProps {
  indicator: KpiIndicator;
  years: string[];
  districtId: string;
  districtShortName: string;
  viewMode: ViewMode;
  peer: PeerSeries | null;
  statewideHighlightId: string;
  statewideAverageRates?: RateValue[];
  targetLabelPrefix?: string;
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
  statewideAverageRates,
  targetLabelPrefix = 'Oregon 2029–30',
  appearance,
  isEditMode,
  compact,
  activeYearIndex,
  onSelectYearIndex,
  onChangeValue,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [showTargetLabel, setShowTargetLabel] = useState(false);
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
  const startX = count > 7 ? 42 : 36;
  const stepX =
    count <= 4 ? 92 : count <= 7 ? 68 : Math.max(50, Math.floor(490 / (count - 1)));
  const endX = startX + stepX * (count - 1);
  const viewWidth = Math.max(360, endX + 26);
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
  const targetLabel =
    indicator.targetGoalLabel ||
    `${targetLabelPrefix} ${
      targetLabelPrefix === 'Coos Bay' ? 'goal' : statusWord
    } · ${target.toFixed(1)}%`;
  const gradientId = `perf-grad-${indicator.id}`;
  const peerGradientId = `perf-grad-peer-${indicator.id}`;
  const bgGradientId = `perf-grad-bg-${indicator.id}`;

  const { primaryStops, peerStops, bgStops } = useMemo(() => {
    const t = Math.max(0.1, Math.min(99.9, target));
    const samples = [0, t / 3, (2 * t) / 3, t - 0.001, t, 100];
    return {
      primaryStops: samples.map((rate, idx) => ({
        key: idx,
        offset: `${rate}%`,
        color: interpolateResultColor(
          rate,
          target,
          appearance.goal,
          appearance.low
        ),
      })),
      peerStops: samples.map((rate, idx) => ({
        key: idx,
        offset: `${rate}%`,
        color: lightenResultColor(
          rate,
          target,
          appearance.goal,
          appearance.low,
          0.42
        ),
      })),
      bgStops: samples.map((rate, idx) => ({
        key: idx,
        offset: `${rate}%`,
        color: lightenResultColor(
          rate,
          target,
          appearance.goal,
          appearance.low,
          0.72
        ),
      })),
    };
  }, [target, appearance.goal, appearance.low]);

  const statewideTraces = useMemo<StatewideTrace[]>(() => {
    if (viewMode !== 'statewide') return [];
    const traces: StatewideTrace[] = [];

    if (indicator.odeIndex !== null) {
      const odeIdx = indicator.odeIndex;
      for (const [id, district] of Object.entries(odeDistrictData.districts)) {
        const rates: RateValue[] =
          id === districtId
            ? indicator.values
            : years.map((_, yIdx) => district.rates[odeIdx]?.[yIdx] ?? null);
        const points = rates.map((rate, year) =>
          typeof rate === 'number' && Number.isFinite(rate)
            ? { x: axisX(year), y: axisY(rate), year, rate }
            : null
        );
        traces.push({
          id,
          name: id === districtId ? districtShortName : district.name,
          rates,
          points,
        });
      }
    }

    if (
      statewideAverageRates &&
      statewideAverageRates.some((r) => typeof r === 'number')
    ) {
      const points = statewideAverageRates.map((rate, year) =>
        typeof rate === 'number' && Number.isFinite(rate)
          ? { x: axisX(year), y: axisY(rate), year, rate }
          : null
      );
      traces.push({
        id: 'oregon-statewide',
        name: 'Oregon Statewide (All Students)',
        rates: statewideAverageRates,
        points,
      });
    }

    return traces;
  }, [
    viewMode,
    indicator.odeIndex,
    indicator.values,
    districtId,
    districtShortName,
    years,
    statewideAverageRates,
    startX,
    stepX,
  ]);

  const selectedStatewideTrace = useMemo(() => {
    if (viewMode !== 'statewide') return null;
    if (statewideHighlightId === 'median') {
      return statewideTraces.find((t) => t.id === 'oregon-statewide') || null;
    }
    return statewideTraces.find((t) => t.id === statewideHighlightId) || null;
  }, [viewMode, statewideHighlightId, statewideTraces]);

  const activeStatewideDisplay =
    pinnedTrace ||
    hoverTrace ||
    (selectedStatewideTrace ? { trace: selectedStatewideTrace, point: null } : null);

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
    let best = isTouch ? 12 : 7;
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
                Math.min(
                  1,
                  ((cursorX - start.x) * dx + (cursorY - start.y) * dy) / denom
                )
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

  const toggleTargetLabel = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setShowTargetLabel((v) => !v);
  };

  const allEmpty = indicator.values.every((v) => v === null || !Number.isFinite(v));
  const chartHeightPx = compact
    ? Math.round(appearance.height * 0.82)
    : appearance.height;

  const readoutText = useMemo(() => {
    if (viewMode !== 'statewide') return '';
    if (!activeStatewideDisplay) {
      if (
        indicator.odeIndex === null &&
        (!statewideAverageRates || statewideAverageRates.every((v) => v === null))
      ) {
        return 'Local measure — no statewide series available.';
      }
      return 'Hover or click any Oregon line to inspect results.';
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
  }, [
    viewMode,
    activeStatewideDisplay,
    indicator.odeIndex,
    statewideAverageRates,
    years,
  ]);

  const yearFontSize = count > 6 ? 9.5 : 11;
  const valueFontSize = count > 6 ? 10.5 : 12.5;
  const plotLeft = 1;
  const plotRight = viewWidth - 8;

  const lineStrokeForPair = (
    rateA: number,
    rateB: number,
    gradId: string,
    whiteMix: number
  ) => {
    if (Math.abs(rateA - rateB) < 0.01) {
      return whiteMix === 0
        ? interpolateResultColor(rateB, target, appearance.goal, appearance.low)
        : lightenResultColor(
            rateB,
            target,
            appearance.goal,
            appearance.low,
            whiteMix
          );
    }
    return `url(#${gradId})`;
  };

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        preserveAspectRatio="xMinYMid meet"
        style={{ height: `${chartHeightPx}px` }}
        className={`w-full block select-none ${
          isEditMode
            ? 'cursor-crosshair'
            : viewMode === 'statewide'
            ? 'cursor-pointer'
            : ''
        }`}
        role="img"
        aria-label={`${districtShortName}. ${indicator.name}.`}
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
            {primaryStops.map((s) => (
              <stop key={s.key} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
          <linearGradient
            id={peerGradientId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={axisY(0)}
            y2={axisY(100)}
          >
            {peerStops.map((s) => (
              <stop key={s.key} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
          <linearGradient
            id={bgGradientId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={axisY(0)}
            y2={axisY(100)}
          >
            {bgStops.map((s) => (
              <stop key={s.key} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
        </defs>

        {/* Layer 1: Y-axis horizontal guides aligned flush left */}
        {[100, 50, 0].map((rate) => (
          <g key={rate}>
            <line
              x1={plotLeft}
              y1={axisY(rate)}
              x2={plotRight}
              y2={axisY(rate)}
              stroke="#dde3e5"
              strokeWidth={0.75}
            />
            <text
              x={plotLeft + 1}
              y={rate === 100 ? axisY(100) + 10.5 : axisY(rate) - 3.5}
              textAnchor="start"
              fontSize="10"
              fill="#64748b"
              style={{
                paintOrder: 'stroke',
                stroke: '#ffffff',
                strokeWidth: '2px',
              }}
            >
              {rate}%
            </text>
          </g>
        ))}

        {/* Layer 2: Green target attainment shading band behind data lines */}
        <rect
          x={plotLeft}
          width={plotRight - plotLeft}
          y={axisY(100)}
          height={Math.max(0, axisY(target) - axisY(100))}
          fill={appearance.goal}
          fillOpacity={showTargetLabel ? 0.17 : 0.12}
          className="cursor-pointer"
          onClick={toggleTargetLabel}
        />

        {/* Layer 3: Edit Mode interactive column hit zones */}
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

        {/* Layer 4 & 5: Statewide background traces + highlighted peer in lighter green/red */}
        {viewMode === 'statewide' && (
          <g className="pointer-events-none">
            {statewideTraces
              .filter(
                (t) =>
                  t.id !== districtId &&
                  t.id !== 'oregon-statewide' &&
                  t.id !== activeStatewideDisplay?.trace.id
              )
              .map((trace) => (
                <g key={trace.id} strokeWidth={0.85}>
                  {trace.points.map((pt, i) => {
                    if (!pt) return null;
                    const prev = trace.points[i - 1];
                    const dotFill = lightenResultColor(
                      pt.rate,
                      target,
                      appearance.goal,
                      appearance.low,
                      0.72
                    );
                    return (
                      <React.Fragment key={i}>
                        {prev && (
                          <line
                            x1={prev.x}
                            y1={prev.y}
                            x2={pt.x}
                            y2={pt.y}
                            stroke={lineStrokeForPair(
                              prev.rate,
                              pt.rate,
                              bgGradientId,
                              0.72
                            )}
                          />
                        )}
                        <circle cx={pt.x} cy={pt.y} r={1.3} fill={dotFill} />
                      </React.Fragment>
                    );
                  })}
                </g>
              ))}

            {activeStatewideDisplay &&
              activeStatewideDisplay.trace.id !== districtId && (
                <g>
                  {activeStatewideDisplay.trace.points.map((pt, i) => {
                    if (!pt) return null;
                    const prev = activeStatewideDisplay.trace.points[i - 1];
                    const dotFill = lightenResultColor(
                      pt.rate,
                      target,
                      appearance.goal,
                      appearance.low,
                      0.42
                    );
                    return (
                      <React.Fragment key={i}>
                        {prev && (
                          <line
                            x1={prev.x}
                            y1={prev.y}
                            x2={pt.x}
                            y2={pt.y}
                            stroke={lineStrokeForPair(
                              prev.rate,
                              pt.rate,
                              peerGradientId,
                              0.42
                            )}
                            strokeWidth={2.0}
                            strokeLinecap="round"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={2.5}
                          fill={dotFill}
                          stroke="#ffffff"
                          strokeWidth={0.8}
                        />
                      </React.Fragment>
                    );
                  })}
                </g>
              )}
          </g>
        )}

        {/* Layer 6: Compare view peer overlay in lighter green/red */}
        {viewMode === 'compare' && peer && (
          <g className="pointer-events-none">
            {peer.rates.map((rate, i) => {
              if (typeof rate !== 'number' || !Number.isFinite(rate)) return null;
              const cx = axisX(i);
              const cy = axisY(rate);
              const prev = peer.rates[i - 1];
              const hasPrev = typeof prev === 'number' && Number.isFinite(prev);
              const peerPointColor = lightenResultColor(
                rate,
                target,
                appearance.goal,
                appearance.low,
                0.42
              );
              return (
                <g key={`peer-${i}`}>
                  {hasPrev && (
                    <line
                      x1={axisX(i - 1)}
                      y1={axisY(prev)}
                      x2={cx}
                      y2={cy}
                      stroke={lineStrokeForPair(prev, rate, peerGradientId, 0.42)}
                      strokeWidth={1.75}
                      strokeDasharray="2 3"
                    />
                  )}
                  <path
                    d={`M${cx},${cy - 3.5}l3.5,3.5 -3.5,3.5 -3.5,-3.5z`}
                    fill="#ffffff"
                    stroke={peerPointColor}
                    strokeWidth={1.6}
                  />
                </g>
              );
            })}
            {years.map((_, i) => {
              const rate = peer.rates[i];
              const labelColor =
                typeof rate === 'number' && Number.isFinite(rate)
                  ? lightenResultColor(
                      rate,
                      target,
                      appearance.goal,
                      appearance.low,
                      0.35
                    )
                  : '#94a3b8';
              return (
                <text
                  key={`peer-lbl-${i}`}
                  x={axisX(i)}
                  y="151"
                  textAnchor="middle"
                  fontSize={count > 6 ? 9.5 : 11}
                  fontWeight="700"
                  fill={labelColor}
                >
                  {formatRate(rate)}
                </text>
              );
            })}
          </g>
        )}

        {/* Layer 7: Primary CBSD trend line, dots, and labels (identical green/red scale in all views) */}
        {indicator.values.map((rate, i) => {
          if (rate === null || !Number.isFinite(rate)) return null;
          const prev = i > 0 ? indicator.values[i - 1] : null;
          const hasPrev = prev !== null && Number.isFinite(prev);
          const cx = axisX(i);
          const cy = axisY(rate);
          const dotColor = interpolateResultColor(
            rate,
            target,
            appearance.goal,
            appearance.low
          );

          return (
            <g key={`pt-${i}`}>
              {hasPrev && (
                <line
                  x1={axisX(i - 1)}
                  y1={axisY(prev)}
                  x2={cx}
                  y2={cy}
                  stroke={lineStrokeForPair(prev, rate, gradientId, 0)}
                  strokeWidth={appearance.weight}
                  strokeLinecap="round"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isEditMode ? 5 : 3.75}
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
                y={cy - 9}
                textAnchor="middle"
                fontSize={valueFontSize}
                fontWeight="700"
                fill={dotColor}
                style={{
                  paintOrder: 'stroke',
                  stroke: '#ffffff',
                  strokeWidth: '2.5px',
                }}
              >
                {rate.toFixed(1)}%
              </text>
            </g>
          );
        })}

        {/* Layer 8 (TOP): Green dotted target line layered above all data lines in all views */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Toggle ${targetLabel}`}
          className="cursor-pointer focus:outline-none"
          onClick={toggleTargetLabel}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleTargetLabel(e);
            }
          }}
        >
          <line
            x1={plotLeft}
            x2={plotRight}
            y1={axisY(target)}
            y2={axisY(target)}
            stroke={appearance.goal}
            strokeWidth={1.5}
            strokeDasharray="4 2"
          />
          <line
            x1={plotLeft}
            x2={plotRight}
            y1={axisY(target)}
            y2={axisY(target)}
            stroke="transparent"
            strokeWidth={14}
          />
          {showTargetLabel && (
            <text
              x={plotRight - 2}
              y="17"
              textAnchor="end"
              fontSize="11"
              fontWeight="600"
              fill={appearance.goal}
              style={{
                paintOrder: 'stroke',
                stroke: '#ffffff',
                strokeWidth: '2.5px',
              }}
            >
              {targetLabel}
            </text>
          )}
        </g>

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
            fontSize={yearFontSize}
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
