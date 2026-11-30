import React, { useState } from 'react';
import type { TabThemeMeta } from '../data/defaultDashboard';
import type { SourceLink } from '../types/dashboard';
import { ModalShell } from './ModalShell';

interface PgtInfoModalProps {
  open: boolean;
  onClose: () => void;
  tabMeta: TabThemeMeta;
  sourcesIntro: string;
  sources: SourceLink[];
}

export const PgtInfoModal: React.FC<PgtInfoModalProps> = ({
  open,
  onClose,
  tabMeta,
  sourcesIntro,
  sources,
}) => {
  const [showGraphic, setShowGraphic] = useState(false);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={tabMeta.sectionTitle}
      maxWidthClass={showGraphic ? 'max-w-3xl' : 'max-w-lg'}
    >
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        {tabMeta.subtitle && (
          <p className="font-semibold text-purple-900">{tabMeta.subtitle}</p>
        )}

        <p>{tabMeta.overviewText}</p>

        <div className="space-y-2 border-t border-slate-200 pt-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Reading the charts
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
            <li>
              <strong>Color scale:</strong> Coos Bay results transition from red
              tones below the target to green at or above the goal.
            </li>
            {tabMeta.id === 'pgts' ? (
              <li>
                <strong>Peer &amp; statewide lines:</strong> In Compare and
                Statewide views, other Oregon districts and the statewide average
                appear in lighter green or red shades based on their own goal
                attainment.
              </li>
            ) : (
              <li>
                <strong>Coos Bay closeness focus:</strong> This section uses ODE
                Report Card records exclusively to measure Coos Bay’s own
                closeness to its {tabMeta.tabLabel.toLowerCase()} KPI targets;
                unpublished local metrics can be updated in Edit Mode.
              </li>
            )}
            <li>
              <strong>Target line:</strong> The green dotted threshold sits on
              top of all lines; click the green target band or dotted line on
              any chart to toggle the goal label.
            </li>
          </ul>
        </div>

        {tabMeta.graphicUrl && (
          <div className="border-t border-slate-200 pt-3 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowGraphic((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
            >
              {showGraphic
                ? `Hide original ${tabMeta.tabLabel} KPI graphic`
                : `View original ${tabMeta.tabLabel} KPI graphic`}
            </button>

            {showGraphic && (
              <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
                <img
                  src={tabMeta.graphicUrl}
                  alt={`${tabMeta.sectionTitle} reference chart`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block"
                />
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-slate-600 border-t border-slate-200 pt-3">
          {sourcesIntro}
        </p>

        {sources.length > 0 && (
          <ul className="list-disc pl-5 space-y-1 pt-2 border-t border-slate-200 text-xs">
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
      </div>
    </ModalShell>
  );
};
