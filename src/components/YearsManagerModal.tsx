import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface YearsManagerModalProps {
  open: boolean;
  years: string[];
  onClose: () => void;
  onSaveYears: (nextYears: string[], indexMap: (number | null)[]) => void;
}

export const YearsManagerModal: React.FC<YearsManagerModalProps> = ({
  open,
  years,
  onClose,
  onSaveYears,
}) => {
  const [draftYears, setDraftYears] = useState<Array<{ label: string; origIdx: number | null }>>([]);

  useEffect(() => {
    if (open) {
      setDraftYears(years.map((label, origIdx) => ({ label, origIdx })));
    }
  }, [open, years]);

  const handleAddYear = () => {
    const last = draftYears[draftYears.length - 1]?.label || '2026–27';
    const match = last.match(/(\d{4})[–-](\d{2})/);
    let nextLabel = '2027–28';
    if (match) {
      const start = parseInt(match[1], 10) + 1;
      const end = (parseInt(match[2], 10) + 1) % 100;
      nextLabel = `${start}–${String(end).padStart(2, '0')}`;
    }
    setDraftYears([...draftYears, { label: nextLabel, origIdx: null }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftYears
      .map((item) => ({
        label: item.label.trim(),
        origIdx: item.origIdx,
      }))
      .filter((item) => item.label.length > 0);
    if (cleaned.length < 2) return;
    onSaveYears(
      cleaned.map((c) => c.label),
      cleaned.map((c) => c.origIdx)
    );
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Manage reporting years" maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          Rename academic school years, add future reporting columns, or remove unused years. At least two years are required for trend charts.
        </p>

        <div className="space-y-2">
          {draftYears.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                required
                value={item.label}
                onChange={(e) => {
                  const next = [...draftYears];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setDraftYears(next);
                }}
                className="flex-1 px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
              <button
                type="button"
                disabled={draftYears.length <= 2}
                onClick={() =>
                  setDraftYears(draftYears.filter((_, i) => i !== idx))
                }
                aria-label={`Remove ${item.label}`}
                className="p-2 rounded-md border border-slate-200 text-rose-700 hover:bg-rose-50 disabled:opacity-35 disabled:pointer-events-none"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddYear}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-800 border border-sky-200 bg-sky-50/60 rounded-md hover:bg-sky-100/70"
        >
          <Plus className="w-3.5 h-3.5" />
          Add academic year
        </button>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
          >
            Apply years
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
