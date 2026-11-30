import React, { useState } from 'react';
import type { KpiIndicator } from '../types/dashboard';
import { computeIndicatorSummary } from '../utils/calculations';
import { ModalShell } from './ModalShell';

interface BoardSummaryModalProps {
  open: boolean;
  onClose: () => void;
  indicators: KpiIndicator[];
  years: string[];
  goalColumnLabel?: string;
  isEditMode: boolean;
  onChangeValue: (indicatorId: string, yearIndex: number, value: number | null) => void;
  onChangeTarget: (indicatorId: string, target: number) => void;
  onJumpToIndicator: (indicatorId: string) => void;
}

export const BoardSummaryModal: React.FC<BoardSummaryModalProps> = ({
  open,
  onClose,
  indicators,
  years,
  goalColumnLabel = 'Oregon goal',
  isEditMode,
  onChangeValue,
  onChangeTarget,
  onJumpToIndicator,
}) => {
  const [tableEdit, setTableEdit] = useState(false);
  const showInputs = isEditMode || tableEdit;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Summary"
      maxWidthClass={showInputs ? 'max-w-5xl' : 'max-w-4xl'}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-sm text-slate-600">
          Annual change and distance to goal are in percentage points. A dash means there are insufficient data.
        </p>
        <button
          type="button"
          onClick={() => setTableEdit((v) => !v)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            showInputs
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          {showInputs ? 'View summary' : 'Edit values in table'}
        </button>
      </div>

      <div
        className="overflow-x-auto border border-slate-200 rounded-md"
        role="region"
        tabIndex={0}
        aria-label="District results and statewide targets"
      >
        <table className="w-full text-left border-collapse tabular-nums text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th scope="col" className="px-3 py-2.5">
                Measure
              </th>
              {showInputs ? (
                <>
                  {years.map((yr) => (
                    <th key={yr} scope="col" className="px-2 py-2.5 text-right">
                      {yr}
                    </th>
                  ))}
                  <th scope="col" className="px-2 py-2.5 text-right">
                    {goalColumnLabel} (%)
                  </th>
                </>
              ) : (
                <>
                  <th scope="col" className="px-3 py-2.5">
                    Latest district result
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Annual change
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    {goalColumnLabel}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Distance to goal
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {indicators.map((ind) => {
              const summary = computeIndicatorSummary(ind, years);
              const isAboveOrAt =
                summary.distance !== null && summary.distance <= 0.04;
              return (
                <tr key={ind.id} className="hover:bg-slate-50/70">
                  <th scope="row" className="px-3 py-2.5 font-medium text-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToIndicator(ind.id);
                      }}
                      className="text-left text-sky-800 hover:underline focus-visible:outline-none focus-visible:underline"
                    >
                      {ind.name}
                    </button>
                  </th>

                  {showInputs ? (
                    <>
                      {years.map((yr, yIdx) => {
                        const val = ind.values[yIdx];
                        return (
                          <td key={`${ind.id}-${yr}`} className="px-2 py-2 text-right">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              placeholder="—"
                              aria-label={`${ind.name} ${yr}`}
                              value={val === null || val === undefined ? '' : val}
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                if (raw === '') {
                                  onChangeValue(ind.id, yIdx, null);
                                  return;
                                }
                                const parsed = parseFloat(raw);
                                if (!Number.isNaN(parsed)) {
                                  onChangeValue(
                                    ind.id,
                                    yIdx,
                                    Math.max(0, Math.min(100, Math.round(parsed * 10) / 10))
                                  );
                                }
                              }}
                              className="w-18 px-2 py-1 text-right text-xs tabular-nums border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                            />
                          </td>
                        );
                      })}
                      <td className="px-2 py-2 text-right">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          aria-label={`${ind.name} ${goalColumnLabel}`}
                          value={ind.target}
                          onChange={(e) => {
                            const parsed = parseFloat(e.target.value);
                            if (!Number.isNaN(parsed)) {
                              onChangeTarget(
                                ind.id,
                                Math.max(0, Math.min(100, Math.round(parsed * 10) / 10))
                              );
                            }
                          }}
                          className="w-18 px-2 py-1 text-right text-xs tabular-nums border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2.5 text-slate-700">
                        {summary.latestText}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        {summary.annualChangeText}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700">
                        {ind.targetGoalLabel ? ind.targetGoalLabel.replace(/^Coos Bay goal · /i, '') : `${ind.target.toFixed(1)}%`}
                        {ind.targetStatus === 'Draft' ? ' (draft)' : ''}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-medium ${
                          summary.distance === null
                            ? 'text-slate-500'
                            : isAboveOrAt
                            ? 'text-emerald-700'
                            : 'text-rose-800'
                        }`}
                      >
                        {summary.gapText}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ModalShell>
  );
};
