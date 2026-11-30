import type { RateValue } from '../data/odeDistrictData';

export type TargetStatus = 'Adopted' | 'Draft';

export type TypefaceOption = 'district' | 'system' | 'serif' | 'mono';

export type ViewMode = 'trends' | 'compare' | 'statewide';

export type KpiTabId = 'pgts' | 'district' | 'elementary' | 'junior-high' | 'high-school';
export type LevelTabId = Exclude<KpiTabId, 'pgts' | 'district'>;

export interface SourceLink {
  id: string;
  label: string;
  url: string;
}

export interface KpiIndicator {
  id: string;
  odeIndex: number | null; // Maps to index 0..7 in odeDistrictData for PGT peer/statewide overlay
  group: string;
  name: string;
  familyQuestion: string;
  definition: string;
  whyImportant?: string;
  methodNote: string;
  target: number;
  targetStatus: TargetStatus;
  targetGoalLabel?: string;
  values: (number | null)[];
  districtTargets?: (number | null)[];
  customSourceLinks?: SourceLink[];
}

export interface DashboardMetadata {
  districtId: string;
  districtName: string;
  districtShortName: string;
  districtUrl: string;
  cycleLabel: string;
  dashboardTitle: string;
  reviewDate: string;
  footerAttribution: string;
  sourcesIntro: string;
  comparisonNote: string;
}

export interface AppearanceSettings {
  font: TypefaceOption;
  height: number;
  weight: number;
  ink: string;
  goal: string;
  low: string;
}

export interface DashboardState {
  metadata: DashboardMetadata;
  years: string[];
  indicators: KpiIndicator[];
  levelIndicators?: Record<LevelTabId, KpiIndicator[]>;
  sources: SourceLink[];
}

export interface PeerSeries {
  name: string;
  rates: RateValue[];
  counts?: number[];
}
