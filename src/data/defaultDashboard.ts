import { odeDistrictData } from './odeDistrictData';
import type {
  AppearanceSettings,
  DashboardState,
  KpiIndicator,
  SourceLink,
} from '../types/dashboard';

export const DEFAULT_YEARS: string[] = ['2023–24', '2024–25', '2025–26', '2026–27'];

export const DEFAULT_SOURCES: SourceLink[] = [
  {
    id: 'src-ode-targets',
    label: 'ODE statewide targets, including the draft local measures',
    url: 'https://www.oregon.gov/ode/accountability/Documents/Statewide%20Performance%20Growth%20Targets.pdf',
  },
  {
    id: 'src-district-update',
    label: 'District accountability update',
    url: 'https://www.cbd9.net/index.php?articleID=87349416&pageID=smartSiteFeed&psqFeed=true',
  },
  {
    id: 'src-worldlink',
    label: 'District report coverage',
    url: 'https://bloximages.chicago2.vip.townnews.com/theworldlink.com/content/tncms/assets/v3/editorial/a/e3/ae317f16-3ba9-4679-b910-b1e9fea05d39/693794ff52046.pdf.pdf',
  },
  {
    id: 'src-ode-grad',
    label: 'ODE graduation report',
    url: 'https://www.ode.state.or.us/apps/OregonReportCard/Dashboard/Institution/1965?dshBrdNm=FourYearGraduation&schlYear=20242025',
  },
  {
    id: 'src-ode-faq',
    label: 'Oregon accountability framework',
    url: 'https://www.oregon.gov/ode/accountability/pages/accountability-faq.aspx',
  },
  {
    id: 'src-local-manual',
    label: 'Local metrics manual, p. 7',
    url: 'https://www.oregon.gov/ode/accountability/Documents/LocalMetricsTechnicalManual2026.pdf',
  },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  font: 'district',
  height: 196,
  weight: 2.25,
  ink: '#1e2928',
  goal: '#2f7d4d',
  low: '#7a211d',
};

const INDICATOR_SPECS: Array<{
  id: string;
  odeIndex: number | null;
  group: string;
  name: string;
  familyQuestion: string;
  definition: string;
  methodNote: string;
  target: number;
  targetStatus: 'Adopted' | 'Draft';
}> = [
  {
    id: 'k2-attendance',
    odeIndex: 0,
    group: 'Attendance',
    name: 'K–2 regular attendance',
    familyQuestion: 'How many young students attend regularly?',
    definition:
      'Eligible kindergarten through second-grade students who attend more than 90% of their enrolled days.',
    methodNote:
      'K–2 rates combine the published counts of regular attenders in kindergarten and grades 1 and 2, divided by the combined eligible enrollment. All three grades must have public counts.',
    target: 82.0,
    targetStatus: 'Adopted',
  },
  {
    id: 'k12-attendance',
    odeIndex: 1,
    group: 'Attendance',
    name: 'K–12 regular attendance',
    familyQuestion: 'How many students attend regularly across the district?',
    definition:
      'Eligible students across the district who attend more than 90% of their enrolled days.',
    methodNote: 'District-level results for all students.',
    target: 78.3,
    targetStatus: 'Adopted',
  },
  {
    id: 'third-grade-reading',
    odeIndex: 2,
    group: 'Learning',
    name: 'Third-grade reading',
    familyQuestion: 'How many third graders meet Oregon’s English language arts standard?',
    definition:
      'Third graders who meet or exceed the proficiency standard on Oregon’s English language arts assessment.',
    methodNote: 'District-level results for all students.',
    target: 52.6,
    targetStatus: 'Adopted',
  },
  {
    id: 'eighth-grade-math',
    odeIndex: 3,
    group: 'Learning',
    name: 'Eighth-grade mathematics',
    familyQuestion: 'How many eighth graders meet Oregon’s math standard?',
    definition:
      'Eighth graders who meet or exceed the proficiency standard on Oregon’s mathematics assessment.',
    methodNote: 'District-level results for all students.',
    target: 52.0,
    targetStatus: 'Adopted',
  },
  {
    id: 'ninth-grade-ontrack',
    odeIndex: 4,
    group: 'High school',
    name: 'Ninth-grade on-track',
    familyQuestion: 'Are freshmen earning enough credits?',
    definition:
      'Eligible first-year high school students who earn at least one-quarter of the credits required for graduation.',
    methodNote: 'Full academic year students, as reported by ODE.',
    target: 94.9,
    targetStatus: 'Adopted',
  },
  {
    id: 'four-year-graduation',
    odeIndex: 5,
    group: 'High school',
    name: 'Four-year graduation',
    familyQuestion: 'How many students earn a diploma in four years?',
    definition:
      'Students in the adjusted cohort who earn a regular or modified diploma within four years of entering high school.',
    methodNote: 'District-level results for all students.',
    target: 92.3,
    targetStatus: 'Adopted',
  },
  {
    id: 'five-year-completion',
    odeIndex: 6,
    group: 'High school',
    name: 'Five-year completion',
    familyQuestion: 'How many students earn a diploma or GED within five years?',
    definition:
      'Students in the adjusted cohort who earn a qualifying diploma or GED within five years of entering high school.',
    methodNote: 'District-level results for all students.',
    target: 95.4,
    targetStatus: 'Adopted',
  },
  {
    id: 'postsecondary-readiness',
    odeIndex: null,
    group: 'District-selected',
    name: 'Postsecondary readiness',
    familyQuestion:
      'How many high school completers have already earned college credit or a qualifying exam score?',
    definition:
      'Five-year cohort completers who earned college dual credit, scored 3 or higher on an AP exam, or scored 4 or higher on an IB exam. Each qualifying student counts once.',
    methodNote: 'No comparable public district series was located for this local measure.',
    target: 58.1,
    targetStatus: 'Draft',
  },
];

export function buildIndicatorsForDistrict(districtId: string): KpiIndicator[] {
  const district = odeDistrictData.districts[districtId];
  return INDICATOR_SPECS.map((spec) => {
    const rawRates =
      spec.odeIndex !== null && district?.rates[spec.odeIndex]
        ? district.rates[spec.odeIndex]
        : [];
    const values = DEFAULT_YEARS.map((_, idx) => {
      const val = rawRates[idx];
      return typeof val === 'number' && Number.isFinite(val) ? val : null;
    });
    return {
      ...spec,
      values,
    };
  });
}

export function createDefaultDashboardState(districtId = '1965'): DashboardState {
  const district = odeDistrictData.districts[districtId];
  const isCoosBay = districtId === '1965';
  const districtName = isCoosBay
    ? 'Coos Bay School District'
    : district?.name || 'Coos Bay School District';
  const districtShortName = district?.name || 'Coos Bay SD 9';

  return {
    metadata: {
      districtId,
      districtName,
      districtShortName,
      districtUrl: isCoosBay ? 'https://www.cbd9.net/' : '',
      cycleLabel: '2026–27 indicators',
      dashboardTitle: 'Oregon Department of Education Key Performance Indicators',
      reviewDate: 'Reviewed November 20, 2026',
      footerAttribution: districtShortName,
      sourcesIntro:
        'The dashed line marks Oregon’s statewide 2029–30 target. Shading shows the range at or above it. Gaps indicate years awaiting verified district results. The postsecondary readiness target is a draft.',
      comparisonNote:
        'The median is the middle rate among other Oregon school districts with an exact public value for that KPI and year. Each district counts once. Focus district, schools, and charter-school rows are excluded. Coverage can vary by year. Blue diamonds mark comparison rates. A dash means no comparable value is available. ODE ranges appear as text only.',
    },
    years: [...DEFAULT_YEARS],
    indicators: buildIndicatorsForDistrict(districtId),
    sources: DEFAULT_SOURCES.map((s) => ({ ...s })),
  };
}
