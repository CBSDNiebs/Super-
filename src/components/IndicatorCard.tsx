import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Info,
  Pencil,
  Trash2,
} from 'lucide-react';
import type {
  AppearanceSettings,
  KpiIndicator,
  PeerSeries,
  ViewMode,
} from '../types/dashboard';
import { computeIndicatorSummary, formatRate } from '../utils/calculations';
import { TrendChartSvg } from './TrendChartSvg';

interface IndicatorCardProps {
  indicator: KpiIndicator;
  index: number;
  totalCount: number;
  years: string[];
  districtId: string;
  districtShortName: string;
  viewMode: ViewMode;
  peer: PeerSeries | null;
  statewideHighlightId: string;
  appearance: AppearanceSettings;
  isEditMode: boolean;
  compact: boolean;
  onOpenInfo: (indicator: KpiIndicator) => void;
  onOpenEditModal: (indicator: KpiIndicator) => void;
  onChangeValue: (indicatorId: string, yearIndex: number, value: number | null) => void;
  onChangeTarget: (indicatorId: string, target: number) => void;
  onMoveIndicator: (index: number, direction: -1 | 1) => void;
  onDeleteIndicator: (indicatorId: string) => void;
}

export const IndicatorCard: React.FC<IndicatorCardProps> = ({
  indicator,
  index,
  totalCount,
  years,
  districtId,
  districtShortName,
  viewMode,
  peer,
  statewideHighlightId,
  appearance,
  isEditMode,
  compact,
  onOpenInfo,
  onOpenEditModal,
  onChangeValue,
  onChangeTarget,
  onMoveIndicator,
  onDeleteIndicator,
}) => {
  const [activeYearIndex, setActiveYearIndex] = useState<number | null>(null);
  const summary = computeIndicatorSummary(indicator, years);

  const comparisonCaption = () => {
    if (viewMode !== 'compare' || !peer) return null;
    let latestSameIdx = -1;
    for (let i = years.length - 1; i >= 0; i--) {
      const distVal = indicator.values[i];
      const peerVal = peer.rates[i];
      if (
        distVal !== null &&
        Number.isFinite(distVal) &&
        typeof peerVal === 'number' &&
        Number.isFinite(peerVal)
      ) {
        latestSameIdx = i;
        break;
      }
    }

    if (latestSameIdx < 0) {
      return (
        <div className="mt-1.5 text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-[#275b98]">◇ {peer.name}</span>
          <br />
          No exact same-year comparison available.
        </div>
      );
    }

    const peerRate = peer.rates[latestSameIdx] as number;
    const distRate = indicator.values[latestSameIdx] as number;
    const gap = Math.round((distRate - peerRate) * 10);
    const diffText =
      gap === 0
        ? 'level with this comparison'
        : `${(Math.abs(gap) / 10).toFixed(1)} percentage points ${
            gap > 0 ? 'above' : 'below'
          }`;
    const peerCount = peer.counts?.[latestSameIdx];

    return (
      <div className="mt-1.5 text-xs text-slate-600 leading-relaxed tabular-nums">
        <span className="font-semibold text-[#275b98]">◇ {peer.name}</span>
        <br />
        {years[latestSameIdx]} · {districtShortName} {diffText}
        {peerCount ? ` · ${peerCount} districts` : ''}
      </div>
    );
  };

  return (
    <article
      id={`measure-${indicator.id}`}
      className={`kpi-card border-b border-slate-200/90 ${
        compact ? 'py-3' : 'py-5'
      } flex flex-col`}
    >
      {/* Header row: quiet kicker + title + functional actions */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          {!compact && (
            <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-0.5">
              <span>{indicator.group}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {indicator.targetStatus} 2029–30 goal {indicator.target.toFixed(1)}%
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <h2
              className={`font-semibold tracking-tight leading-snug ${
                compact ? 'text-base' : 'text-lg md:text-xl'
              }`}
              style={{ color: appearance.ink }}
            >
              {indicator.name}
            </h2>
            <button
              type="button"
              onClick={() => onOpenInfo(indicator)}
              aria-label={`About ${indicator.name}`}
              title={`About ${indicator.name}`}
              className="no-print inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary metric on right or edit controls */}
        <div className="flex items-center gap-1 shrink-0">
          {!isEditMode ? (
            !compact && (
              <div className="text-right tabular-nums">
                <div className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                  {summary.latest !== null ? formatRate(summary.latest) : 'Pending'}
                </div>
                <div className="text-xs text-slate-500 whitespace-nowrap">
                  {summary.gapText}
                </div>
              </div>
            )
          ) : (
            <div className="no-print flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMoveIndicator(index, -1)}
                disabled={index === 0}
                title="Move indicator up"
                aria-label={`Move ${indicator.name} up`}
                className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMoveIndicator(index, 1)}
                disabled={index === totalCount - 1}
                title="Move indicator down"
                aria-label={`Move ${indicator.name} down`}
                className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenEditModal(indicator)}
                title="Edit indicator details"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                Details
              </button>
              <button
                type="button"
                onClick={() => onDeleteIndicator(indicator.id)}
                title="Delete indicator"
                aria-label={`Delete ${indicator.name}`}
                className="p-1.5 rounded border border-slate-200 text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SVG Trend Chart */}
      <TrendChartSvg
        indicator={indicator}
        years={years}
        districtId={districtId}
        districtShortName={districtShortName}
        viewMode={viewMode}
        peer={peer}
        statewideHighlightId={statewideHighlightId}
        appearance={appearance}
        isEditMode={isEditMode}
        compact={compact}
        activeYearIndex={activeYearIndex}
        onSelectYearIndex={setActiveYearIndex}
        onChangeValue={(yearIndex, value) =>
          onChangeValue(indicator.id, yearIndex, value)
        }
      />

      {comparisonCaption()}

      {/* Inline Year-by-Year Editor in Edit Mode */}
      {isEditMode && (
        <div className="no-print mt-3 pt-3 border-t border-slate-200/80 bg-slate-50/70 rounded-lg p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-600">
              Edit rates (%) or drag points on chart
            </span>
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Goal %</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={indicator.target}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!Number.isNaN(val)) {
                    onChangeTarget(
                      indicator.id,
                      Math.max(0, Math.min(100, Math.round(val * 10) / 10))
                    );
                  }
                }}
                className="w-16 px-2 py-1 text-xs font-medium tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {years.map((year, yIdx) => {
              const val = indicator.values[yIdx];
              const isSelected = activeYearIndex === yIdx;
              return (
                <div key={`${indicator.id}-yr-${yIdx}`} className="flex flex-col gap-1">
                  <label
                    htmlFor={`input-${indicator.id}-${yIdx}`}
                    className={`text-[11px] font-medium tabular-nums ${
                      isSelected ? 'text-sky-700' : 'text-slate-600'
                    }`}
                  >
                    {year}
                  </label>
                  <div className="flex items-center">
                    <input
                      id={`input-${indicator.id}-${yIdx}`}
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      placeholder="Pending"
                      value={val === null || val === undefined ? '' : val}
                      onFocus={() => setActiveYearIndex(yIdx)}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (raw === '') {
                          onChangeValue(indicator.id, yIdx, null);
                          return;
                        }
                        const parsed = parseFloat(raw);
                        if (!Number.isNaN(parsed)) {
                          const clamped = Math.max(
                            0,
                            Math.min(100, Math.round(parsed * 10) / 10)
                          );
                          onChangeValue(indicator.id, yIdx, clamped);
                        }
                      }}
                      className={`w-full px-2 py-1.5 text-xs tabular-nums bg-white border rounded focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                        isSelected ? 'border-sky-500' : 'border-slate-300'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
};
