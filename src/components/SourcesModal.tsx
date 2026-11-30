import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { DashboardMetadata, SourceLink } from '../types/dashboard';
import { ModalShell } from './ModalShell';

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
  metadata: DashboardMetadata;
  sources: SourceLink[];
  isEditMode: boolean;
  onUpdateMetadata: (patch: Partial<DashboardMetadata>) => void;
  onUpdateSources: (nextSources: SourceLink[]) => void;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({
  open,
  onClose,
  metadata,
  sources,
  isEditMode,
  onUpdateMetadata,
  onUpdateSources,
}) => {
  const [editing, setEditing] = useState(false);
  const showEdit = isEditMode || editing;

  const handleAddLink = () => {
    onUpdateSources([
      ...sources,
      {
        id: `src-${Date.now().toString(36)}`,
        label: 'New source document',
        url: 'https://www.oregon.gov/ode/',
      },
    ]);
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Sources & methodology" maxWidthClass="max-w-2xl">
      <div className="space-y-5 text-sm text-slate-700">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              showEdit
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {showEdit ? 'Preview sources' : 'Edit sources'}
          </button>
        </div>

        {showEdit ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chart target & band note
              </label>
              <textarea
                rows={3}
                value={metadata.sourcesIntro}
                onChange={(e) =>
                  onUpdateMetadata({ sourcesIntro: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                District comparison methodology
              </label>
              <textarea
                rows={3}
                value={metadata.comparisonNote}
                onChange={(e) =>
                  onUpdateMetadata({ comparisonNote: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Reference links
                </span>
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-800 border border-sky-200 bg-sky-50/70 rounded hover:bg-sky-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add link
                </button>
              </div>
              <div className="space-y-2">
                {sources.map((src, idx) => (
                  <div key={src.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1.2fr_auto] gap-2">
                    <input
                      type="text"
                      value={src.label}
                      placeholder="Label"
                      onChange={(e) => {
                        const next = [...sources];
                        next[idx] = { ...next[idx], label: e.target.value };
                        onUpdateSources(next);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                    />
                    <input
                      type="url"
                      value={src.url}
                      placeholder="https://..."
                      onChange={(e) => {
                        const next = [...sources];
                        next[idx] = { ...next[idx], url: e.target.value };
                        onUpdateSources(next);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSources(sources.filter((s) => s.id !== src.id))
                      }
                      aria-label={`Remove ${src.label}`}
                      className="p-1.5 border border-slate-200 rounded text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <label className="block">
                <span className="block text-xs font-semibold text-slate-700 mb-1">
                  Footer attribution
                </span>
                <input
                  type="text"
                  value={metadata.footerAttribution}
                  onChange={(e) =>
                    onUpdateMetadata({ footerAttribution: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-slate-700 mb-1">
                  Review date
                </span>
                <input
                  type="text"
                  value={metadata.reviewDate}
                  onChange={(e) =>
                    onUpdateMetadata({ reviewDate: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="leading-relaxed">{metadata.sourcesIntro}</p>

            <ul className="list-disc pl-5 space-y-1.5">
              {sources.map((src) => (
                <li key={src.id}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-800 underline underline-offset-2 hover:text-sky-950"
                  >
                    {src.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                District comparisons
              </h3>
              <p className="text-slate-600 leading-relaxed">
                {metadata.comparisonNote}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Open any indicator’s info button (ⓘ) for direct ODE source workbook links.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
              <span>
                {metadata.footerAttribution} · {metadata.reviewDate}
              </span>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
