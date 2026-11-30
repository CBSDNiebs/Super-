import React from 'react';
import { odeDistrictData } from '../data/odeDistrictData';
import type { KpiIndicator, SourceLink } from '../types/dashboard';
import { computeIndicatorSummary } from '../utils/calculations';
import { ModalShell } from './ModalShell';

interface IndicatorInfoModalProps {
  indicator: KpiIndicator | null;
  years: string[];
  sources: SourceLink[];
  onClose: () => void;
  onEditIndicator?: (indicator: KpiIndicator) => void;
}

export const IndicatorInfoModal: React.FC<IndicatorInfoModalProps> = ({
  indicator,
  years,
  sources,
  onClose,
  onEditIndicator,
}) => {
  if (!indicator) return null;

  const summary = computeIndicatorSummary(indicator, years);
  const workbookEntries =
    indicator.odeIndex !== null
      ? Object.entries(odeDistrictData.sources[indicator.odeIndex] || {})
      : [];

  const relevantLinks: SourceLink[] = [];
  if (sources[0]) relevantLinks.push(sources[0]);
  if (sources[1]) relevantLinks.push(sources[1]);
  if (indicator.id === 'four-year-graduation' && sources[3]) {
    relevantLinks.push(sources[3]);
  }
  if (indicator.id === 'postsecondary-readiness' && sources[5]) {
    relevantLinks.push(sources[5]);
  }

  return (
    <ModalShell
      open={Boolean(indicator)}
      onClose={onClose}
      title={indicator.name}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-sm text-slate-700">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {indicator.familyQuestion}
          </h3>
          <p className="mt-1 text-base font-bold text-[#163c55] tabular-nums">
            {summary.latestText}
          </p>
        </div>

        <p className="leading-relaxed">{indicator.definition}</p>

        <div className="pt-2 border-t border-slate-200 space-y-2">
          <p className="text-slate-600">{indicator.methodNote}</p>

          {workbookEntries.length > 0 && (
            <p className="text-xs text-slate-600">
              ODE workbooks{' '}
              <span aria-hidden="true">·</span>{' '}
              {workbookEntries.map(([yrIdx, url], idx) => (
                <React.Fragment key={yrIdx}>
                  {idx > 0 && <span aria-hidden="true"> · </span>}
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-800 underline underline-offset-2 hover:text-sky-950"
                  >
                    {years[Number(yrIdx)] || `Year ${Number(yrIdx) + 1}`}
                  </a>
                </React.Fragment>
              ))}
            </p>
          )}
        </div>

        {relevantLinks.length > 0 && (
          <ul className="list-disc pl-5 space-y-1 pt-2 border-t border-slate-200">
            {relevantLinks.map((link) => (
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
