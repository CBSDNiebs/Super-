import React from 'react';
import { odeDistrictData } from '../data/odeDistrictData';
import type { KpiIndicator, SourceLink } from '../types/dashboard';
import { computeIndicatorSummary } from '../utils/calculations';
import { ModalShell } from './ModalShell';

interface IndicatorInfoModalProps {
  indicator: KpiIndicator | null;
  years: string[];
  sources: SourceLink[];
  isComponentTab?: boolean;
  onClose: () => void;
  onEditIndicator?: (indicator: KpiIndicator) => void;
}

export const IndicatorInfoModal: React.FC<IndicatorInfoModalProps> = ({
  indicator,
  years,
  sources,
  isComponentTab = false,
  onClose,
  onEditIndicator,
}) => {
  if (!indicator) return null;

  const summary = computeIndicatorSummary(indicator, years);
  const statewideSeries =
    !isComponentTab && indicator.odeIndex !== null
      ? odeDistrictData.statewideAverages[indicator.odeIndex]
      : null;

  let latestStateIdx = -1;
  if (statewideSeries) {
    for (let i = statewideSeries.length - 1; i >= 0; i--) {
      if (typeof statewideSeries[i] === 'number' && Number.isFinite(statewideSeries[i])) {
        latestStateIdx = i;
        break;
      }
    }
  }

  return (
    <ModalShell
      open={Boolean(indicator)}
      onClose={onClose}
      title={indicator.name}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-1.5 tabular-nums">
          <span>{indicator.group}</span>
          <span aria-hidden="true">·</span>
          <span>
            {isComponentTab
              ? indicator.targetGoalLabel || `Coos Bay goal ${indicator.target.toFixed(1)}%`
              : `${indicator.targetStatus} 2029–30 goal ${indicator.target.toFixed(1)}%`}
          </span>
          {summary.distance !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  summary.distance > 0.04 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {summary.gapText}
              </span>
            </>
          )}
        </div>

        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {indicator.familyQuestion}
          </h3>
          <p className="mt-1 text-base font-bold text-[#163c55] tabular-nums">
            {summary.latestText}
          </p>
          {latestStateIdx >= 0 && statewideSeries && (
            <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
              Oregon Statewide (All Students) in {years[latestStateIdx] ?? ''}:{' '}
              <span className="font-semibold text-slate-800">
                {Number(statewideSeries[latestStateIdx]).toFixed(1)}%
              </span>
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-0.5">
              What it measures
            </div>
            <p className="leading-relaxed">{indicator.definition}</p>
          </div>

          {indicator.whyImportant && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-0.5">
                Why it’s important
              </div>
              <p className="leading-relaxed">{indicator.whyImportant}</p>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 space-y-2">
          <p className="text-slate-600">{indicator.methodNote}</p>
        </div>

        {sources.length > 0 && (
          <ul className="list-disc pl-5 space-y-1 pt-2 border-t border-slate-200">
            {sources.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-800 underline underline-offset-2 hover:text-sky-950"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}

        {onEditIndicator && (
          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditIndicator(indicator);
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Edit this indicator
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
