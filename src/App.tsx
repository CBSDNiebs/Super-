import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarRange,
  Check,
  Download,
  FileJson,
  LayoutGrid,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Undo2,
  Upload,
} from 'lucide-react';
import { AppearanceModal } from './components/AppearanceModal';
import { BoardSummaryModal } from './components/BoardSummaryModal';
import { IndicatorCard } from './components/IndicatorCard';
import { IndicatorEditorModal } from './components/IndicatorEditorModal';
import { IndicatorInfoModal } from './components/IndicatorInfoModal';
import { SourcesModal } from './components/SourcesModal';
import { YearsManagerModal } from './components/YearsManagerModal';
import {
  buildIndicatorsForDistrict,
  createDefaultDashboardState,
  DEFAULT_APPEARANCE,
} from './data/defaultDashboard';
import { odeDistrictData } from './data/odeDistrictData';
import type {
  AppearanceSettings,
  DashboardMetadata,
  DashboardState,
  KpiIndicator,
  SourceLink,
  ViewMode,
} from './types/dashboard';
import {
  computeComparisonForIndicator,
  exportDashboardToCsv,
  getSortedPeerDistricts,
} from './utils/calculations';

const DASHBOARD_STORAGE_KEY = 'oregon-school-pulse-state-v1';
const APPEARANCE_STORAGE_KEY = 'oregon-school-pulse-appearance-v1';
const COMPACT_STORAGE_KEY = 'oregon-school-pulse-compact-v1';

const FONT_STACKS: Record<AppearanceSettings['font'], { display: string; body: string }> = {
  district: {
    display: '"Plus Jakarta Sans", system-ui, sans-serif',
    body: '"Public Sans", system-ui, sans-serif',
  },
  system: {
    display: 'system-ui, -apple-system, sans-serif',
    body: 'system-ui, -apple-system, sans-serif',
  },
  serif: {
    display: 'Georgia, Cambria, serif',
    body: 'Georgia, Cambria, serif',
  },
  mono: {
    display: '"JetBrains Mono", ui-monospace, monospace',
    body: '"JetBrains Mono", ui-monospace, monospace',
  },
};

function loadInitialDashboard(): DashboardState {
  try {
    const raw = localStorage.getItem(DASHBOARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DashboardState;
      if (
        parsed &&
        parsed.metadata &&
        Array.isArray(parsed.years) &&
        Array.isArray(parsed.indicators)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default state
  }
  return createDefaultDashboardState('1965');
}

function loadInitialAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
      return { ...DEFAULT_APPEARANCE, ...parsed };
    }
  } catch {
    // Fallback
  }
  return { ...DEFAULT_APPEARANCE };
}

export default function App() {
  const [dashboard, setDashboard] = useState<DashboardState>(loadInitialDashboard);
  const [history, setHistory] = useState<DashboardState[]>([]);
  const [appearance, setAppearance] = useState<AppearanceSettings>(loadInitialAppearance);
  const [compact, setCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COMPACT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('trends');
  const [peerSelection, setPeerSelection] = useState('median');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [logoFailed, setLogoFailed] = useState(false);

  // Modals
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showSourcesModal, setShowSourcesModal] = useState(false);
  const [showYearsModal, setShowYearsModal] = useState(false);
  const [infoIndicator, setInfoIndicator] = useState<KpiIndicator | null>(null);
  const [editingIndicator, setEditingIndicator] = useState<{
    open: boolean;
    indicator: KpiIndicator | null;
  }>({ open: false, indicator: null });

  const [confirmReset, setConfirmReset] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Persist dashboard edits
  useEffect(() => {
    try {
      localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(dashboard));
    } catch {
      // Ignore storage quota errors
    }
  }, [dashboard]);

  // Persist & apply appearance CSS variables
  useEffect(() => {
    const root = document.documentElement.style;
    const stack = FONT_STACKS[appearance.font] || FONT_STACKS.district;
    root.setProperty('--font-display', stack.display);
    root.setProperty('--font-body', stack.body);
    root.setProperty('--ink', appearance.ink);
    root.setProperty('--goal', appearance.goal);
    root.setProperty('--low', appearance.low);
    root.setProperty('--chart-height', `${appearance.height}px`);
    root.setProperty('--chart-weight', `${appearance.weight}px`);
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // Ignore
    }
  }, [appearance]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPACT_STORAGE_KEY, String(compact));
    } catch {
      // Ignore
    }
  }, [compact]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const commitChange = (updater: (prev: DashboardState) => DashboardState) => {
    setDashboard((prev) => {
      setHistory((h) => [...h.slice(-19), prev]);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setDashboard(previous);
      showNotice('Reverted last edit');
      return h.slice(0, -1);
    });
  };

  const handleUpdateMetadata = (patch: Partial<DashboardMetadata>) => {
    commitChange((prev) => ({
      ...prev,
      metadata: { ...prev.metadata, ...patch },
    }));
  };

  const handleChangeIndicatorValue = (
    indicatorId: string,
    yearIndex: number,
    value: number | null
  ) => {
    commitChange((prev) => ({
      ...prev,
      indicators: prev.indicators.map((ind) => {
        if (ind.id !== indicatorId) return ind;
        const nextValues = [...ind.values];
        while (nextValues.length < prev.years.length) nextValues.push(null);
        nextValues[yearIndex] = value;
        return { ...ind, values: nextValues };
      }),
    }));
  };

  const handleChangeIndicatorTarget = (indicatorId: string, target: number) => {
    commitChange((prev) => ({
      ...prev,
      indicators: prev.indicators.map((ind) =>
        ind.id === indicatorId ? { ...ind, target } : ind
      ),
    }));
  };

  const handleMoveIndicator = (index: number, direction: -1 | 1) => {
    commitChange((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.indicators.length) return prev;
      const next = [...prev.indicators];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return { ...prev, indicators: next };
    });
  };

  const handleDeleteIndicator = (indicatorId: string) => {
    commitChange((prev) => ({
      ...prev,
      indicators: prev.indicators.filter((ind) => ind.id !== indicatorId),
    }));
    showNotice('Indicator removed');
  };

  const handleSaveIndicatorModal = (saved: KpiIndicator, isNew: boolean) => {
    commitChange((prev) => {
      if (isNew) {
        return { ...prev, indicators: [...prev.indicators, saved] };
      }
      return {
        ...prev,
        indicators: prev.indicators.map((ind) =>
          ind.id === saved.id ? saved : ind
        ),
      };
    });
    showNotice(isNew ? `Added ${saved.name}` : `Updated ${saved.name}`);
  };

  const handleSaveYears = (nextYears: string[], indexMap: (number | null)[]) => {
    commitChange((prev) => ({
      ...prev,
      years: nextYears,
      indicators: prev.indicators.map((ind) => ({
        ...ind,
        values: indexMap.map((origIdx) =>
          origIdx !== null ? ind.values[origIdx] ?? null : null
        ),
      })),
    }));
    showNotice('Updated reporting years');
  };

  const handleUpdateSources = (nextSources: SourceLink[]) => {
    commitChange((prev) => ({
      ...prev,
      sources: nextSources,
    }));
  };

  const handleSwitchFocusDistrict = (districtId: string) => {
    const entry = odeDistrictData.districts[districtId];
    if (!entry) return;
    commitChange((prev) => {
      const defaults = buildIndicatorsForDistrict(districtId);
      const isCoosBay = districtId === '1965';
      return {
        ...prev,
        metadata: {
          ...prev.metadata,
          districtId,
          districtName: isCoosBay ? 'Coos Bay School District' : entry.name,
          districtShortName: entry.name,
          districtUrl: isCoosBay ? 'https://www.cbd9.net/' : '',
          footerAttribution: entry.name,
        },
        years: ['2023–24', '2024–25', '2025–26', '2026–27'],
        indicators: defaults,
      };
    });
    if (peerSelection === districtId) {
      setPeerSelection('median');
    }
    showNotice(`Loaded ODE data for ${entry.name}`);
  };

  const handleResetAll = () => {
    commitChange(() => createDefaultDashboardState('1965'));
    setAppearance({ ...DEFAULT_APPEARANCE });
    setConfirmReset(false);
    setGroupFilter('All');
    showNotice('Restored original Coos Bay ODE dataset');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(dashboard, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = dashboard.metadata.districtShortName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `${slug || 'district'}-kpis.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showNotice('Exported editable JSON snapshot');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DashboardState;
        if (
          parsed &&
          parsed.metadata &&
          Array.isArray(parsed.years) &&
          Array.isArray(parsed.indicators)
        ) {
          commitChange(() => parsed);
          showNotice(`Imported ${file.name}`);
        } else {
          showNotice('Invalid dashboard JSON file');
        }
      } catch {
        showNotice('Could not parse JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const peerDistricts = useMemo(
    () => getSortedPeerDistricts(dashboard.metadata.districtId),
    [dashboard.metadata.districtId]
  );

  const allDistricts = useMemo(
    () =>
      Object.entries(odeDistrictData.districts).sort((a, b) =>
        a[1].name.localeCompare(b[1].name)
      ),
    []
  );

  const availableGroups = useMemo(() => {
    const set = new Set<string>();
    dashboard.indicators.forEach((ind) => {
      if (ind.group) set.add(ind.group);
    });
    return ['All', ...Array.from(set)];
  }, [dashboard.indicators]);

  const visibleIndicators = useMemo(() => {
    if (groupFilter === 'All') return dashboard.indicators;
    return dashboard.indicators.filter((ind) => ind.group === groupFilter);
  }, [dashboard.indicators, groupFilter]);

  const jumpToIndicator = (indicatorId: string) => {
    setGroupFilter('All');
    setTimeout(() => {
      document
        .getElementById(`measure-${indicatorId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  return (
    <div className="min-h-screen flex flex-col border-t-4 border-[#163c55] bg-[#fbfaf7]">
      {/* Top Bar: 3-zone contract */}
      <header className="no-print border-b border-slate-200 bg-white/95">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Oregon School Pulse
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#indicators"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Indicators
            </a>
            <button
              type="button"
              onClick={() => setShowBoardModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Board Summary
            </button>
            <button
              type="button"
              onClick={() => setShowAppearanceModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Appearance
            </button>
            <button
              type="button"
              onClick={() => setShowSourcesModal(true)}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sources
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isEditMode
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-[#163c55] text-white hover:bg-[#1e4d6c]'
              }`}
            >
              {isEditMode ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Done Editing
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Dashboard
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pb-12">
        {/* District Identity & Dashboard Header */}
        <section className="py-6 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="shrink-0 w-14 h-12 flex items-center justify-center">
                {!logoFailed ? (
                  <img
                    src="/district-logo.png"
                    alt={dashboard.metadata.districtName}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="w-14 h-12 object-contain"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-md bg-[#163c55] text-white flex items-center justify-center font-display font-bold text-sm">
                    ODE
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 border-l border-slate-300 pl-4 sm:pl-5">
                {isEditMode ? (
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        aria-label="District name"
                        value={dashboard.metadata.districtName}
                        onChange={(e) =>
                          handleUpdateMetadata({
                            districtName: e.target.value,
                            districtShortName: e.target.value,
                            footerAttribution: e.target.value,
                          })
                        }
                        className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                      <input
                        type="text"
                        aria-label="Cycle label"
                        value={dashboard.metadata.cycleLabel}
                        onChange={(e) =>
                          handleUpdateMetadata({ cycleLabel: e.target.value })
                        }
                        className="px-2.5 py-1 text-xs text-slate-600 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Dashboard title"
                      value={dashboard.metadata.dashboardTitle}
                      onChange={(e) =>
                        handleUpdateMetadata({ dashboardTitle: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xl sm:text-2xl font-bold tracking-tight bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-600"
                      style={{ color: appearance.ink }}
                    />
                  </div>
                ) : (
                  <>
                    <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span>{dashboard.metadata.districtName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dashboard.metadata.cycleLabel}</span>
                    </div>
                    <h1
                      className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight leading-snug text-balance"
                      style={{ color: appearance.ink }}
                    >
                      {dashboard.metadata.dashboardTitle}
                    </h1>
                  </>
                )}
              </div>
            </div>

            {/* Secondary Mobile Nav & Quick Actions */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBoardModal(true)}
                className="md:hidden px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                Board Summary
              </button>
              <button
                type="button"
                onClick={() =>
                  exportDashboardToCsv(
                    dashboard,
                    viewMode === 'compare',
                    peerSelection
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
          </div>

          {/* Workspace View & Filter Controls */}
          <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* View Mode Segmented Control */}
              <div
                className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg"
                role="group"
                aria-label="Chart display mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('trends')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewMode === 'trends'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  District trends
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('compare')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewMode === 'compare'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Compare districts
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('statewide');
                    setPeerSelection('median');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewMode === 'statewide'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Statewide view
                </button>
              </div>

              {/* Group Filter */}
              <div className="flex items-center gap-1 overflow-x-auto">
                {availableGroups.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setGroupFilter(group)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      groupFilter === group
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                    }`}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompact((v) => !v)}
                aria-pressed={compact}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  compact
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Compact board view
              </button>
            </div>
          </div>

          {/* Comparison / Statewide Peer Selector Bar */}
          {(viewMode === 'compare' || viewMode === 'statewide') && (
            <div className="no-print mt-4 pt-3.5 border-t border-slate-200 flex flex-wrap items-center gap-3">
              <label
                htmlFor="comparison-peer-select"
                className="text-xs font-semibold text-slate-700"
              >
                {viewMode === 'statewide'
                  ? 'Highlight district'
                  : `Compare ${dashboard.metadata.districtShortName} with`}
              </label>
              <select
                id="comparison-peer-select"
                value={peerSelection}
                onChange={(e) => setPeerSelection(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white max-w-full focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                <option value="median">
                  {viewMode === 'statewide'
                    ? 'All Oregon districts'
                    : 'Median of other Oregon districts'}
                </option>
                {peerDistricts.map(([id, dist]) => (
                  <option key={id} value={id}>
                    {dist.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setViewMode('trends')}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-md bg-white hover:bg-slate-50"
              >
                Turn off
              </button>
            </div>
          )}

          {/* Edit Mode Action Bar */}
          {isEditMode && (
            <div className="no-print mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditingIndicator({ open: true, indicator: null })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add indicator
                </button>

                <button
                  type="button"
                  onClick={() => setShowYearsModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <CalendarRange className="w-3.5 h-3.5" />
                  Manage years
                </button>

                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-1">
                  <span className="font-medium whitespace-nowrap">
                    Load district:
                  </span>
                  <select
                    aria-label="Switch focus Oregon school district"
                    value={dashboard.metadata.districtId}
                    onChange={(e) => handleSwitchFocusDistrict(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white max-w-[210px] focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {allDistricts.map(([id, dist]) => (
                      <option key={id} value={id}>
                        {dist.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>

                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  Export JSON
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset defaults
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-md px-2 py-1">
                    <span className="text-xs text-rose-800 font-medium">
                      Reset to Coos Bay ODE data?
                    </span>
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="px-2 py-0.5 text-xs font-semibold bg-rose-700 text-white rounded hover:bg-rose-800"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2 py-0.5 text-xs text-slate-700 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {statusNotice && (
            <div
              role="status"
              className="no-print mt-3 text-xs font-medium text-slate-700"
            >
              {statusNotice}
            </div>
          )}
        </section>

        {/* KPI Charts Grid */}
        <section id="indicators" aria-label="Key Performance Indicators" className="pt-2">
          {visibleIndicators.length === 0 ? (
            <div className="py-16 text-center border-b border-slate-200">
              <p className="text-base font-medium text-slate-700">
                No indicators match this filter.
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                {groupFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setGroupFilter('All')}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                  >
                    Show all indicators
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setEditingIndicator({ open: true, indicator: null })
                  }
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  Add Indicator
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`print-grid-2 grid ${
                compact
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-1'
                  : 'grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-2'
              }`}
            >
              {visibleIndicators.map((indicator) => {
                const actualIdx = dashboard.indicators.findIndex(
                  (i) => i.id === indicator.id
                );
                const peer =
                  viewMode === 'compare'
                    ? computeComparisonForIndicator(
                        indicator.odeIndex,
                        dashboard.years.length,
                        peerSelection,
                        dashboard.metadata.districtId
                      )
                    : null;

                return (
                  <IndicatorCard
                    key={indicator.id}
                    indicator={indicator}
                    index={actualIdx}
                    totalCount={dashboard.indicators.length}
                    years={dashboard.years}
                    districtId={dashboard.metadata.districtId}
                    districtShortName={dashboard.metadata.districtShortName}
                    viewMode={viewMode}
                    peer={peer}
                    statewideHighlightId={peerSelection}
                    appearance={appearance}
                    isEditMode={isEditMode}
                    compact={compact}
                    onOpenInfo={(ind) => setInfoIndicator(ind)}
                    onOpenEditModal={(ind) =>
                      setEditingIndicator({ open: true, indicator: ind })
                    }
                    onChangeValue={handleChangeIndicatorValue}
                    onChangeTarget={handleChangeIndicatorTarget}
                    onMoveIndicator={handleMoveIndicator}
                    onDeleteIndicator={handleDeleteIndicator}
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div>
            <span>{dashboard.metadata.footerAttribution}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>{dashboard.metadata.reviewDate}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://www.oregon.gov/ode/accountability/pages/accountability-faq.aspx"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 underline underline-offset-2"
            >
              Oregon accountability framework
            </a>
            <a
              href="https://www.oregon.gov/ode/accountability/Documents/LocalMetricsTechnicalManual2026.pdf"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 underline underline-offset-2"
            >
              Local metrics manual
            </a>
            <button
              type="button"
              onClick={() => setShowSourcesModal(true)}
              className="hover:text-slate-900 underline underline-offset-2"
            >
              Sources &amp; notes
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <BoardSummaryModal
        open={showBoardModal}
        onClose={() => setShowBoardModal(false)}
        indicators={dashboard.indicators}
        years={dashboard.years}
        isEditMode={isEditMode}
        onChangeValue={handleChangeIndicatorValue}
        onChangeTarget={handleChangeIndicatorTarget}
        onJumpToIndicator={jumpToIndicator}
      />

      <AppearanceModal
        open={showAppearanceModal}
        onClose={() => setShowAppearanceModal(false)}
        appearance={appearance}
        onChange={setAppearance}
      />

      <SourcesModal
        open={showSourcesModal}
        onClose={() => setShowSourcesModal(false)}
        metadata={dashboard.metadata}
        sources={dashboard.sources}
        isEditMode={isEditMode}
        onUpdateMetadata={handleUpdateMetadata}
        onUpdateSources={handleUpdateSources}
      />

      <IndicatorInfoModal
        indicator={infoIndicator}
        years={dashboard.years}
        sources={dashboard.sources}
        onClose={() => setInfoIndicator(null)}
        onEditIndicator={(ind) =>
          setEditingIndicator({ open: true, indicator: ind })
        }
      />

      <IndicatorEditorModal
        open={editingIndicator.open}
        indicator={editingIndicator.indicator}
        years={dashboard.years}
        onClose={() => setEditingIndicator({ open: false, indicator: null })}
        onSave={handleSaveIndicatorModal}
      />

      <YearsManagerModal
        open={showYearsModal}
        years={dashboard.years}
        onClose={() => setShowYearsModal(false)}
        onSaveYears={handleSaveYears}
      />
    </div>
  );
}
