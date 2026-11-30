import React, { useEffect, useState } from 'react';
import type { KpiIndicator, TargetStatus } from '../types/dashboard';
import { ModalShell } from './ModalShell';

interface IndicatorEditorModalProps {
  open: boolean;
  indicator: KpiIndicator | null; // null means creating a new indicator
  years: string[];
  onClose: () => void;
  onSave: (saved: KpiIndicator, isNew: boolean) => void;
}

export const IndicatorEditorModal: React.FC<IndicatorEditorModalProps> = ({
  open,
  indicator,
  years,
  onClose,
  onSave,
}) => {
  const isNew = !indicator;

  const [name, setName] = useState('');
  const [group, setGroup] = useState('District-selected');
  const [familyQuestion, setFamilyQuestion] = useState('');
  const [definition, setDefinition] = useState('');
  const [whyImportant, setWhyImportant] = useState('');
  const [methodNote, setMethodNote] = useState('');
  const [target, setTarget] = useState('75.0');
  const [targetStatus, setTargetStatus] = useState<TargetStatus>('Adopted');
  const [values, setValues] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    if (indicator) {
      setName(indicator.name);
      setGroup(indicator.group);
      setFamilyQuestion(indicator.familyQuestion);
      setDefinition(indicator.definition);
      setWhyImportant(indicator.whyImportant || '');
      setMethodNote(indicator.methodNote);
      setTarget(indicator.target.toFixed(1));
      setTargetStatus(indicator.targetStatus);
      setValues(
        years.map((_, i) =>
          indicator.values[i] !== null && indicator.values[i] !== undefined
            ? String(indicator.values[i])
            : ''
        )
      );
    } else {
      setName('');
      setGroup('District-selected');
      setFamilyQuestion('');
      setDefinition('');
      setWhyImportant('');
      setMethodNote('District-reported local indicator.');
      setTarget('80.0');
      setTargetStatus('Draft');
      setValues(years.map(() => ''));
    }
  }, [open, indicator, years]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const parsedTarget = parseFloat(target);
    const cleanTarget = Number.isFinite(parsedTarget)
      ? Math.max(0, Math.min(100, Math.round(parsedTarget * 10) / 10))
      : 80;

    const parsedValues = years.map((_, i) => {
      const raw = (values[i] || '').trim();
      if (!raw) return null;
      const num = parseFloat(raw);
      return Number.isFinite(num)
        ? Math.max(0, Math.min(100, Math.round(num * 10) / 10))
        : null;
    });

    const id =
      indicator?.id ||
      `${trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;

    onSave(
      {
        id,
        odeIndex: indicator ? indicator.odeIndex : null,
        group: group.trim() || 'District-selected',
        name: trimmedName,
        familyQuestion:
          familyQuestion.trim() || `How is the district performing on ${trimmedName}?`,
        definition: definition.trim() || 'District performance indicator.',
        whyImportant: whyImportant.trim() || undefined,
        methodNote: methodNote.trim() || 'District-level results for all students.',
        target: cleanTarget,
        targetStatus,
        targetGoalLabel: indicator?.targetGoalLabel,
        values: parsedValues,
        customSourceLinks: indicator?.customSourceLinks,
      },
      isNew
    );
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={isNew ? 'Add indicator' : `Edit ${indicator?.name}`}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Indicator name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., CTE pathway completion"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Group
            </label>
            <input
              type="text"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="Attendance, Learning, High school..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Oregon 2029–30 goal (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Goal status
            </label>
            <select
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as TargetStatus)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            >
              <option value="Adopted">Adopted</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Family-friendly question
          </label>
          <input
            type="text"
            value={familyQuestion}
            onChange={(e) => setFamilyQuestion(e.target.value)}
            placeholder="How many students meet this milestone?"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Definition
          </label>
          <textarea
            rows={2}
            value={definition}
            onChange={(e) => setDefinition(e.target.value)}
            placeholder="Describe who is included and how the rate is calculated."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Why it’s important (optional)
          </label>
          <textarea
            rows={2}
            value={whyImportant}
            onChange={(e) => setWhyImportant(e.target.value)}
            placeholder="Explain why this KPI matters for student progress."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Methodology note
          </label>
          <input
            type="text"
            value={methodNote}
            onChange={(e) => setMethodNote(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Yearly rates (%) — leave blank if pending
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {years.map((yr, idx) => (
              <label key={yr} className="block">
                <span className="block text-xs text-slate-600 mb-1 tabular-nums">
                  {yr}
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="Pending"
                  value={values[idx] ?? ''}
                  onChange={(e) => {
                    const next = [...values];
                    next[idx] = e.target.value;
                    setValues(next);
                  }}
                  className="w-full px-2.5 py-1.5 text-sm tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </label>
            ))}
          </div>
        </div>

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
            {isNew ? 'Add indicator' : 'Save changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
