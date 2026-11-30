import React from 'react';
import { DEFAULT_APPEARANCE } from '../data/defaultDashboard';
import type { AppearanceSettings, TypefaceOption } from '../types/dashboard';
import { ModalShell } from './ModalShell';

interface AppearanceModalProps {
  open: boolean;
  onClose: () => void;
  appearance: AppearanceSettings;
  onChange: (next: AppearanceSettings) => void;
}

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  onClose,
  appearance,
  onChange,
}) => {
  return (
    <ModalShell open={open} onClose={onClose} title="Appearance" maxWidthClass="max-w-lg">
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Typeface
            </span>
            <select
              value={appearance.font}
              onChange={(e) =>
                onChange({ ...appearance, font: e.target.value as TypefaceOption })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            >
              <option value="district">District sans (Plus Jakarta)</option>
              <option value="system">System sans</option>
              <option value="serif">Georgia</option>
              <option value="mono">Monospace (JetBrains Mono)</option>
            </select>
          </label>

          <label className="block">
            <span className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Chart height</span>
              <span className="tabular-nums text-slate-500">{appearance.height}px</span>
            </span>
            <input
              type="range"
              min={140}
              max={280}
              value={appearance.height}
              onChange={(e) =>
                onChange({ ...appearance, height: Number(e.target.value) })
              }
              className="w-full accent-slate-800"
            />
          </label>

          <label className="block">
            <span className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Line width</span>
              <span className="tabular-nums text-slate-500">{appearance.weight}px</span>
            </span>
            <input
              type="range"
              min={1}
              max={6}
              step={0.25}
              value={appearance.weight}
              onChange={(e) =>
                onChange({ ...appearance, weight: Number(e.target.value) })
              }
              className="w-full accent-slate-800"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-200">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Headings
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={appearance.ink}
                onChange={(e) => onChange({ ...appearance, ink: e.target.value })}
                className="w-11 h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500">{appearance.ink}</span>
            </div>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target band
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={appearance.goal}
                onChange={(e) => onChange({ ...appearance, goal: e.target.value })}
                className="w-11 h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500">{appearance.goal}</span>
            </div>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Below target
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={appearance.low}
                onChange={(e) => onChange({ ...appearance, low: e.target.value })}
                className="w-11 h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-500">{appearance.low}</span>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_APPEARANCE })}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Restore defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
