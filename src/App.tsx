import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  Info,
  LayoutGrid,
  Palette,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Undo2,
  Upload,
} from 'lucide-react';
import { AppearanceModal } from './components/AppearanceModal';
import { BoardSummaryModal } from './components/BoardSummaryModal';
import { IndicatorCard } from './components/IndicatorCard';
import { IndicatorEditorModal } from './components/IndicatorEditorModal';
import { IndicatorInfoModal } from './components/IndicatorInfoModal';
import { PgtInfoModal } from './components/PgtInfoModal';
import { SourcesModal } from './components/SourcesModal';
import { YearsManagerModal } from './components/YearsManagerModal';
import {
  buildIndicatorsForDistrict,
  buildLevelIndicators,
  createDefaultDashboardState,
  DEFAULT_APPEARANCE,
  DEFAULT_YEARS,
  KPI_TAB_CONFIGS,
} from './data/defaultDashboard';
import { odeDistrictData } from './data/odeDistrictData';
import type {
  AppearanceSettings,
  DashboardMetadata,
  DashboardState,
  KpiIndicator,
  KpiTabId,
  LevelTabId,
  SourceLink,
  ViewMode,
} from './types/dashboard';
import {
  computeComparisonForIndicator,
  exportDashboardToCsv,
  getSortedPeerDistricts,
} from './utils/calculations';

const DASHBOARD_STORAGE_KEY = 'oregon-school-pulse-state-v2';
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

function ensureLevelIndicators(
  raw?: Partial<Record<LevelTabId, KpiIndicator[]>>
): Record<LevelTabId, KpiIndicator[]> {
  const defaults = buildLevelIndicators();
  const defaultMusic = defaults.elementary.find(
    (ind) => ind.id === 'elem-music-enrollment'
  );
  const rawElementary =
    Array.isArray(raw?.elementary) && raw.elementary.length > 0
      ? raw.elementary.map((ind) => {
          if (
            ind.id === 'elem-music-enrollment' &&
            defaultMusic &&
            ind.values.every((v) => v === null || v === undefined)
          ) {
            return {
              ...ind,
              values: [...defaultMusic.values],
              methodNote: defaultMusic.methodNote,
            };
          }
          return ind;
        })
      : defaults.elementary;

  return {
    elementary: rawElementary,
    'junior-high':
      Array.isArray(raw?.['junior-high']) && raw['junior-high'].length > 0
        ? raw['junior-high']
        : defaults['junior-high'],
    'high-school':
      Array.isArray(raw?.['high-school']) && raw['high-school'].length > 0
        ? raw['high-school']
        : defaults['high-school'],
  };
}

function getTabIndicators(state: DashboardState, tab: KpiTabId): KpiIndicator[] {
  if (tab === 'pgts') return state.indicators;
  const levels = ensureLevelIndicators(state.levelIndicators);
  if (tab === 'district') {
    return [
      ...levels.elementary,
      ...levels['junior-high'],
      ...levels['high-school'],
    ];
  }
  return levels[tab];
}

function mapTabIndicators(
  state: DashboardState,
  tab: KpiTabId,
  mapper: (list: KpiIndicator[]) => KpiIndicator[]
): DashboardState {
  if (tab === 'pgts') {
    return { ...state, indicators: mapper(state.indicators) };
  }
  const levels = ensureLevelIndicators(state.levelIndicators);
  if (tab === 'district') {
    return {
      ...state,
      levelIndicators: {
        elementary: mapper(levels.elementary),
        'junior-high': mapper(levels['junior-high']),
        'high-school': mapper(levels['high-school']),
      },
    };
  }
  return {
    ...state,
    levelIndicators: {
      ...levels,
      [tab]: mapper(levels[tab]),
    },
  };
}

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
        return {
          ...parsed,
          metadata: {
            ...parsed.metadata,
            dashboardTitle:
              parsed.metadata.dashboardTitle ===
              'Oregon Department of Education Key Performance Indicators'
                ? 'Key Performance Indicators'
                : parsed.metadata.dashboardTitle,
          },
          levelIndicators: ensureLevelIndicators(parsed.levelIndicators),
        };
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
  const [activeTab, setActiveTab] = useState<KpiTabId>('pgts');
  const [viewMode, setViewMode] = useState<ViewMode>('trends');
  const [peerSelection, setPeerSelection] = useState('oregon-statewide');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [logoFailed, setLogoFailed] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pgtsExpanded, setPgtsExpanded] = useState(true);
  const [showPgtInfoModal, setShowPgtInfoModal] = useState(false);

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
  const filterMenuRef = useRef<HTMLDivElement | null>(null);

  // Close filter dropdown on outside click or Escape
  useEffect(() => {
    if (!filterOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
        setConfirmReset(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterOpen(false);
        setConfirmReset(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filterOpen]);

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
    commitChange((prev) =>
      mapTabIndicators(prev, activeTab, (list) =>
        list.map((ind) => {
          if (ind.id !== indicatorId) return ind;
          const nextValues = [...ind.values];
          while (nextValues.length < prev.years.length) nextValues.push(null);
          nextValues[yearIndex] = value;
          return { ...ind, values: nextValues };
        })
      )
    );
  };

  const handleChangeIndicatorTarget = (indicatorId: string, target: number) => {
    commitChange((prev) =>
      mapTabIndicators(prev, activeTab, (list) =>
        list.map((ind) => (ind.id === indicatorId ? { ...ind, target } : ind))
      )
    );
  };

  const handleMoveIndicator = (
    index: number,
    direction: -1 | 1,
    levelScope?: LevelTabId
  ) => {
    const targetTab: KpiTabId = levelScope ?? activeTab;
    commitChange((prev) =>
      mapTabIndicators(prev, targetTab, (list) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= list.length) return list;
        const next = [...list];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      })
    );
  };

  const handleDeleteIndicator = (indicatorId: string) => {
    commitChange((prev) =>
      mapTabIndicators(prev, activeTab, (list) =>
        list.filter((ind) => ind.id !== indicatorId)
      )
    );
    showNotice('Indicator removed');
  };

  const handleSaveIndicatorModal = (saved: KpiIndicator, isNew: boolean) => {
    commitChange((prev) => {
      if (isNew && activeTab === 'district') {
        const levels = ensureLevelIndicators(prev.levelIndicators);
        const g = saved.group.toLowerCase();
        const targetLevel: LevelTabId = g.includes('high')
          ? 'high-school'
          : g.includes('junior') || g.includes('middle')
          ? 'junior-high'
          : 'elementary';
        return {
          ...prev,
          levelIndicators: {
            ...levels,
            [targetLevel]: [...levels[targetLevel], saved],
          },
        };
      }
      return mapTabIndicators(prev, activeTab, (list) => {
        if (isNew) {
          return [...list, saved];
        }
        return list.map((ind) => (ind.id === saved.id ? saved : ind));
      });
    });
    showNotice(isNew ? `Added ${saved.name}` : `Updated ${saved.name}`);
  };

  const handleSaveYears = (nextYears: string[], indexMap: (number | null)[]) => {
    const remapList = (list: KpiIndicator[]) =>
      list.map((ind) => ({
        ...ind,
        values: indexMap.map((origIdx) =>
          origIdx !== null ? ind.values[origIdx] ?? null : null
        ),
      }));

    commitChange((prev) => {
      const levels = ensureLevelIndicators(prev.levelIndicators);
      return {
        ...prev,
        years: nextYears,
        indicators: remapList(prev.indicators),
        levelIndicators: {
          elementary: remapList(levels.elementary),
          'junior-high': remapList(levels['junior-high']),
          'high-school': remapList(levels['high-school']),
        },
      };
    });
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
        years: [...DEFAULT_YEARS],
        indicators: defaults,
      };
    });
    if (peerSelection === districtId) {
      setPeerSelection('oregon-statewide');
    }
    showNotice(`Loaded ODE data for ${entry.name}`);
  };

  const handleResetAll = () => {
    commitChange(() => createDefaultDashboardState('1965'));
    setAppearance({ ...DEFAULT_APPEARANCE });
    setConfirmReset(false);
    setGroupFilter('All');
    setFilterOpen(false);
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
          commitChange(() => ({
            ...parsed,
            levelIndicators: ensureLevelIndicators(parsed.levelIndicators),
          }));
          setFilterOpen(false);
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

  const isPgtTab = activeTab === 'pgts';
  const activeTabMeta = KPI_TAB_CONFIGS[activeTab];
  const activeIndicators = useMemo(
    () => getTabIndicators(dashboard, activeTab),
    [dashboard, activeTab]
  );

  const availableGroups = useMemo(() => {
    const set = new Set<string>();
    activeIndicators.forEach((ind) => {
      if (ind.group) set.add(ind.group);
    });
    return ['All', ...Array.from(set)];
  }, [activeIndicators]);

  const visibleIndicators = useMemo(() => {
    if (!isPgtTab || groupFilter === 'All') return activeIndicators;
    return activeIndicators.filter((ind) => ind.group === groupFilter);
  }, [activeIndicators, isPgtTab, groupFilter]);

  const jumpToIndicator = (indicatorId: string) => {
    setGroupFilter('All');
    setTimeout(() => {
      document
        .getElementById(`measure-${indicatorId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (isPgtTab) {
      if (viewMode === 'compare') {
        const peerLabel =
          peerSelection === 'oregon-statewide'
            ? 'Oregon Statewide (All Students)'
            : peerSelection === 'median'
            ? 'Other districts’ median'
            : odeDistrictData.districts[peerSelection]?.name || 'Peer district';
        parts.push(`Comparing: ${peerLabel}`);
      } else if (viewMode === 'statewide') {
        parts.push('Statewide view');
      }
      if (groupFilter !== 'All') {
        parts.push(groupFilter);
      }
    } else {
      parts.push('Coos Bay ODE & local KPI targets');
    }
    if (isEditMode) {
      parts.push('Editing');
    }
    return parts.join(' · ');
  }, [isPgtTab, viewMode, peerSelection, groupFilter, isEditMode]);

  return (
    <div className="min-h-screen flex flex-col border-t-4 border-[#163c55] bg-white">
      <main id="top" className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pb-12">
        {/* Clean District Identity & Dashboard Title */}
        <header className="pt-6 pb-5 border-b border-slate-200">
          <div className="flex items-start sm:items-center gap-4">
            <div className="shrink-0 w-14 h-12 flex items-center justify-center">
              {!logoFailed ? (
                <img
                  src={`${import.meta.env.BASE_URL}district-logo.png`}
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
                <h1
                  className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight leading-snug text-balance"
                  style={{ color: appearance.ink }}
                >
                  {dashboard.metadata.dashboardTitle}
                </h1>
              )}
            </div>
          </div>
        </header>

        {/* Goal Toggle: Drop-down on mobile, Apple-style Segmented Control on tablet/desktop */}
        <nav
          aria-label="KPI sections"
          className="no-print pt-4 pb-1 flex items-center gap-3 sm:overflow-x-auto"
        >
          <span
            id="goal-toggle-label"
            className="text-sm font-semibold text-slate-700 shrink-0"
          >
            Goal
          </span>

          {/* Mobile Drop-down Menu */}
          <div className="sm:hidden relative flex-1 max-w-[240px]">
            <select
              aria-labelledby="goal-toggle-label"
              value={activeTab}
              onChange={(e) => {
                setActiveTab(e.target.value as KpiTabId);
                setGroupFilter('All');
                setFilterOpen(false);
              }}
              className="w-full appearance-none pl-3.5 pr-9 py-2 text-sm font-semibold rounded-[10px] bg-slate-100 border border-slate-300/90 shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-600"
              style={{ color: activeTabMeta.accentHex }}
            >
              {(
                ['pgts', 'district', 'elementary', 'junior-high', 'high-school'] as KpiTabId[]
              ).map((tabId) => (
                <option key={tabId} value={tabId}>
                  {KPI_TAB_CONFIGS[tabId].tabLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2"
            />
          </div>

          {/* Desktop / Tablet Apple-style Segmented Toggle */}
          <div
            role="tablist"
            aria-labelledby="goal-toggle-label"
            className="hidden sm:inline-flex items-center p-[3px] rounded-[10px] bg-slate-200/80 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] shrink-0"
          >
            {(
              ['pgts', 'district', 'elementary', 'junior-high', 'high-school'] as KpiTabId[]
            ).map((tabId, idx, arr) => {
              const meta = KPI_TAB_CONFIGS[tabId];
              const isActive = activeTab === tabId;
              const nextTabId = arr[idx + 1];
              const showDivider =
                idx < arr.length - 1 && !isActive && activeTab !== nextTabId;
              return (
                <React.Fragment key={tabId}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveTab(tabId);
                      setGroupFilter('All');
                      setFilterOpen(false);
                    }}
                    className={`px-3.5 py-1.5 text-[13px] rounded-[7.5px] transition-all duration-150 whitespace-nowrap shrink-0 ${
                      isActive
                        ? `font-semibold ${meta.activeTabClass}`
                        : 'font-medium text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {meta.tabLabel}
                  </button>
                  {showDivider && (
                    <span
                      aria-hidden="true"
                      className="w-px h-3.5 bg-slate-300/80 mx-0.5 shrink-0"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </nav>

        {/* Active Hide-able KPI Section */}
        <section id={activeTab} aria-labelledby="active-section-heading" className="pt-4">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md border ${activeTabMeta.headerBgClass} ${activeTabMeta.headerBorderClass}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2
                  id="active-section-heading"
                  className="text-base sm:text-lg font-semibold tracking-tight"
                  style={{ color: activeTabMeta.accentHex }}
                >
                  {activeTabMeta.sectionTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPgtInfoModal(true)}
                  aria-label={`About ${activeTabMeta.sectionTitle}`}
                  title={`About ${activeTabMeta.sectionTitle}`}
                  className="no-print inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white/80 transition-colors shrink-0"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
              {activeTabMeta.subtitle && (
                <p className="text-xs font-medium text-purple-800/90 mt-0.5">
                  {activeTabMeta.subtitle}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setPgtsExpanded((prev) => {
                  if (prev) setFilterOpen(false);
                  return !prev;
                });
              }}
              aria-expanded={pgtsExpanded}
              aria-controls="pgt-section-content"
              className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{pgtsExpanded ? 'Hide' : 'Show'}</span>
              {pgtsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>
          </div>

          {pgtsExpanded && (
            <div id="pgt-section-content">
              {/* Single Filter Button Row: located above the first graph inside active section */}
              <div className="no-print pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
          <div className="relative" ref={filterMenuRef}>
            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              aria-expanded={filterOpen}
              aria-haspopup="true"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-600" />
              <span>Filter</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                  filterOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Compact Dropdown Panel directly below Filter button */}
            {filterOpen && (
              <div
                className="absolute left-0 top-full mt-2 z-40 w-[min(92vw,340px)] bg-white border border-slate-300 rounded-lg shadow-xl p-4 space-y-4 text-xs text-slate-700"
                role="menu"
              >
                {/* View Mode (PGTs only — component tabs measure Coos Bay closeness only) */}
                {isPgtTab && (
                  <div>
                    <div className="font-semibold text-slate-900 mb-1.5">
                      Display mode
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
                      <button
                        type="button"
                        onClick={() => setViewMode('trends')}
                        className={`px-2 py-1.5 rounded text-center font-medium transition-colors whitespace-nowrap ${
                          viewMode === 'trends'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Trends
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('compare')}
                        className={`px-2 py-1.5 rounded text-center font-medium transition-colors whitespace-nowrap ${
                          viewMode === 'compare'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('statewide');
                          setPeerSelection('oregon-statewide');
                        }}
                        className={`px-2 py-1.5 rounded text-center font-medium transition-colors whitespace-nowrap ${
                          viewMode === 'statewide'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Statewide
                      </button>
                    </div>

                    {(viewMode === 'compare' || viewMode === 'statewide') && (
                      <div className="mt-2.5">
                        <label
                          htmlFor="dropdown-peer-select"
                          className="block font-medium text-slate-600 mb-1"
                        >
                          {viewMode === 'statewide'
                            ? 'Highlight benchmark or district'
                            : `Compare ${dashboard.metadata.districtShortName} with`}
                        </label>
                        <select
                          id="dropdown-peer-select"
                          value={peerSelection}
                          onChange={(e) => setPeerSelection(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                        >
                          <option value="oregon-statewide">
                            {viewMode === 'statewide'
                              ? 'Oregon Statewide (All Oregon districts)'
                              : 'Oregon Statewide (All Students)'}
                          </option>
                          {viewMode === 'compare' && (
                            <option value="median">
                              Median of other Oregon districts
                            </option>
                          )}
                          {peerDistricts.map(([id, dist]) => (
                            <option key={id} value={id}>
                              {dist.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Group Filter (PGTs only) */}
                {isPgtTab && (
                  <div className="pt-3 border-t border-slate-200">
                    <div className="font-semibold text-slate-900 mb-1.5">
                      Indicator group
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {availableGroups.map((group) => (
                        <button
                          key={group}
                          type="button"
                          onClick={() => setGroupFilter(group)}
                          className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                            groupFilter === group
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {group}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Layout & Views */}
                <div className="pt-3 border-t border-slate-200 space-y-1">
                  <button
                    type="button"
                    onClick={() => setCompact((v) => !v)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-slate-100 text-left font-medium text-slate-800"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutGrid className="w-3.5 h-3.5 text-slate-500" />
                      Compact view
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {compact ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFilterOpen(false);
                      setShowBoardModal(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-slate-100 text-left font-medium text-slate-800"
                  >
                    <Table2 className="w-3.5 h-3.5 text-slate-500" />
                    Summary
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFilterOpen(false);
                      setShowAppearanceModal(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-slate-100 text-left font-medium text-slate-800"
                  >
                    <Palette className="w-3.5 h-3.5 text-slate-500" />
                    Appearance
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFilterOpen(false);
                      setShowSourcesModal(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-slate-100 text-left font-medium text-slate-800"
                  >
                    <Info className="w-3.5 h-3.5 text-slate-500" />
                    Sources &amp; methodology
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        exportDashboardToCsv(
                          dashboard,
                          isPgtTab && viewMode === 'compare',
                          peerSelection,
                          activeIndicators,
                          activeTab
                        );
                        setFilterOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterOpen(false);
                        setTimeout(() => window.print(), 100);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-700"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                  </div>
                </div>

                {/* Edit Dashboard Section */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditMode((v) => !v);
                      setFilterOpen(false);
                    }}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md font-semibold transition-colors ${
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

                  {isEditMode && (
                    <div className="space-y-1.5 pt-1">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFilterOpen(false);
                            setEditingIndicator({ open: true, indicator: null });
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add KPI
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFilterOpen(false);
                            setShowYearsModal(true);
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
                        >
                          <CalendarRange className="w-3.5 h-3.5" />
                          Years
                        </button>
                      </div>

                      {isPgtTab && (
                        <label className="block">
                          <span className="block text-[11px] font-medium text-slate-600 mb-1">
                            Load Oregon district ODE data
                          </span>
                          <select
                            aria-label="Switch focus Oregon school district"
                            value={dashboard.metadata.districtId}
                            onChange={(e) => handleSwitchFocusDistrict(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                          >
                            {allDistricts.map(([id, dist]) => (
                              <option key={id} value={id}>
                                {dist.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={handleUndo}
                          disabled={history.length === 0}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                        >
                          <Undo2 className="w-3 h-3" />
                          Undo
                        </button>
                        <button
                          type="button"
                          onClick={handleExportJson}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                        >
                          <FileJson className="w-3 h-3" />
                          Save JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                        >
                          <Upload className="w-3 h-3" />
                          Load JSON
                        </button>
                      </div>

                      {!confirmReset ? (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-rose-200 text-rose-700 bg-white hover:bg-rose-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset to Coos Bay defaults
                        </button>
                      ) : (
                        <div className="flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5">
                          <span className="text-[11px] font-medium text-rose-800">
                            Reset all edits?
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={handleResetAll}
                              className="px-2 py-0.5 text-[11px] font-semibold bg-rose-700 text-white rounded hover:bg-rose-800"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmReset(false)}
                              className="px-2 py-0.5 text-[11px] text-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {activeFilterSummary && <span>{activeFilterSummary}</span>}
            {statusNotice && (
              <span role="status" className="font-medium text-slate-700">
                {statusNotice}
              </span>
            )}
          </div>
        </div>

        {/* Quick Edit Bar when Edit Mode is active */}
        {isEditMode && (
          <div className="no-print mb-2 py-3 px-4 border border-slate-200 rounded-lg bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setEditingIndicator({ open: true, indicator: null })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add indicator
              </button>
              <button
                type="button"
                onClick={() => setShowYearsModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                <CalendarRange className="w-3.5 h-3.5" />
                Manage years
              </button>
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
            </div>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              Done Editing
            </button>
          </div>
        )}

        {/* KPI Charts Grid */}
        <section id="indicators" aria-label="Key Performance Indicators">
          {visibleIndicators.length === 0 ? (
            <div className="py-16 text-center border-b border-slate-200">
              <p className="text-base font-medium text-slate-700">
                No indicators match this filter.
              </p>
            </div>
          ) : activeTab === 'district' ? (
            <div className="space-y-8 pt-2">
              {(['elementary', 'junior-high', 'high-school'] as LevelTabId[]).map(
                (levelId) => {
                  const levelMeta = KPI_TAB_CONFIGS[levelId];
                  const levelList = ensureLevelIndicators(dashboard.levelIndicators)[levelId];
                  return (
                    <div key={levelId} className="space-y-2">
                      <div
                        className={`flex items-center justify-between px-3.5 py-2 rounded-md border ${levelMeta.headerBgClass} ${levelMeta.headerBorderClass}`}
                      >
                        <h3
                          className="text-sm sm:text-base font-semibold tracking-tight"
                          style={{ color: levelMeta.accentHex }}
                        >
                          {levelMeta.sectionTitle}
                        </h3>
                        <span className="text-xs font-medium text-slate-600 tabular-nums">
                          {levelList.length} goals
                        </span>
                      </div>
                      <div
                        className={`print-grid-2 grid ${
                          compact
                            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-1'
                            : 'grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-2'
                        }`}
                      >
                        {levelList.map((indicator, localIdx) => (
                          <IndicatorCard
                            key={`district-${levelId}-${indicator.id}`}
                            indicator={indicator}
                            index={localIdx}
                            totalCount={levelList.length}
                            years={dashboard.years}
                            districtId="1965"
                            districtShortName="Coos Bay SD 9"
                            viewMode="trends"
                            peer={null}
                            statewideHighlightId={peerSelection}
                            targetLabelPrefix="Coos Bay"
                            appearance={appearance}
                            isEditMode={isEditMode}
                            compact={compact}
                            onOpenInfo={(ind) => setInfoIndicator(ind)}
                            onOpenEditModal={(ind) =>
                              setEditingIndicator({ open: true, indicator: ind })
                            }
                            onChangeValue={handleChangeIndicatorValue}
                            onChangeTarget={handleChangeIndicatorTarget}
                            onMoveIndicator={(idx, dir) =>
                              handleMoveIndicator(idx, dir, levelId)
                            }
                            onDeleteIndicator={handleDeleteIndicator}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }
              )}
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
                const actualIdx = activeIndicators.findIndex(
                  (i) => i.id === indicator.id
                );
                const effectiveViewMode: ViewMode = isPgtTab ? viewMode : 'trends';
                const peer =
                  effectiveViewMode === 'compare'
                    ? computeComparisonForIndicator(
                        indicator.odeIndex,
                        dashboard.years.length,
                        peerSelection,
                        dashboard.metadata.districtId
                      )
                    : null;

                const statewideAverageRates =
                  isPgtTab && indicator.odeIndex !== null
                    ? odeDistrictData.statewideAverages[indicator.odeIndex]
                    : undefined;

                return (
                  <IndicatorCard
                    key={indicator.id}
                    indicator={indicator}
                    index={actualIdx}
                    totalCount={activeIndicators.length}
                    years={dashboard.years}
                    districtId={
                      isPgtTab ? dashboard.metadata.districtId : '1965'
                    }
                    districtShortName={
                      isPgtTab ? dashboard.metadata.districtShortName : 'Coos Bay SD 9'
                    }
                    viewMode={effectiveViewMode}
                    peer={peer}
                    statewideHighlightId={peerSelection}
                    statewideAverageRates={statewideAverageRates}
                    targetLabelPrefix={isPgtTab ? 'Oregon 2029–30' : 'Coos Bay'}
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
              href="https://www.ode.state.or.us/data/ReportCard/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 underline underline-offset-2"
            >
              ODE Report Card Portal
            </a>
            <a
              href="https://www.ode.state.or.us/data/ReportCard/Media"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 underline underline-offset-2"
            >
              Report Card Media Data
            </a>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <BoardSummaryModal
        open={showBoardModal}
        onClose={() => setShowBoardModal(false)}
        indicators={activeIndicators}
        years={dashboard.years}
        goalColumnLabel={isPgtTab ? 'Oregon goal' : 'Coos Bay goal'}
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
        isComponentTab={!isPgtTab}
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

      <PgtInfoModal
        open={showPgtInfoModal}
        onClose={() => setShowPgtInfoModal(false)}
        tabMeta={activeTabMeta}
        sourcesIntro={dashboard.metadata.sourcesIntro}
        sources={dashboard.sources}
      />
    </div>
  );
}
