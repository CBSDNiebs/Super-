import { odeDistrictData } from './odeDistrictData';
import type {
  AppearanceSettings,
  DashboardState,
  KpiIndicator,
  KpiTabId,
  LevelTabId,
  SourceLink,
} from '../types/dashboard';

export const DEFAULT_YEARS: string[] = [
  '2017–18',
  '2018–19',
  '2019–20',
  '2020–21',
  '2021–22',
  '2022–23',
  '2023–24',
  '2024–25',
  '2025–26',
  '2026–27',
];

export const DEFAULT_SOURCES: SourceLink[] = [
  {
    id: 'src-ode-portal',
    label: 'ODE Report Card Data & Profiles Portal',
    url: 'https://www.ode.state.or.us/data/ReportCard/',
  },
  {
    id: 'src-ode-media',
    label: 'ODE At-A-Glance & Report Card Aggregate Media CSVs (2017–18 to 2025–26)',
    url: 'https://www.ode.state.or.us/data/ReportCard/Media',
  },
  {
    id: 'src-ode-reports',
    label: 'ODE School & District Accountability Details Reports (Coos Bay SD 9 #1965)',
    url: 'https://www.ode.state.or.us/data/ReportCard/Reports',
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

export interface TabThemeMeta {
  id: KpiTabId;
  tabLabel: string;
  sectionTitle: string;
  subtitle?: string;
  accentHex: string;
  activeTabClass: string;
  headerBgClass: string;
  headerBorderClass: string;
  graphicUrl?: string;
  overviewText: string;
}

export const KPI_TAB_CONFIGS: Record<KpiTabId, TabThemeMeta> = {
  pgts: {
    id: 'pgts',
    tabLabel: 'State',
    sectionTitle: 'Performance Growth Targets',
    accentHex: '#163c55',
    activeTabClass:
      'bg-white text-[#163c55] shadow-[0_1px_3px_rgba(15,23,42,0.12),0_1px_1px_rgba(15,23,42,0.06)]',
    headerBgClass: 'bg-white',
    headerBorderClass: 'border-slate-200/80',
    overviewText:
      'Performance Growth Targets measure Coos Bay School District’s progress across Oregon’s longitudinal student success indicators relative to adopted and draft 2029–30 statewide goals.',
  },
  district: {
    id: 'district',
    tabLabel: 'District',
    sectionTitle: 'District KPI Goals',
    accentHex: '#0f172a',
    activeTabClass:
      'bg-white text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.12),0_1px_1px_rgba(15,23,42,0.06)]',
    headerBgClass: 'bg-slate-50',
    headerBorderClass: 'border-slate-300',
    overviewText:
      'District KPI Goals bring together all Coos Bay Elementary, Junior High, and High School targets on one page, measuring Coos Bay’s own closeness to each level’s goals.',
  },
  elementary: {
    id: 'elementary',
    tabLabel: 'Elementary',
    sectionTitle: 'Elementary KPI Goals',
    accentHex: '#475569',
    activeTabClass:
      'bg-white text-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.12),0_1px_1px_rgba(15,23,42,0.06)]',
    headerBgClass: 'bg-slate-50',
    headerBorderClass: 'border-slate-300',
    graphicUrl: `${import.meta.env.BASE_URL}assets/aistudio/Screenshot_2026-11-30_3.09.14_PM_2a858f54.png`,
    overviewText:
      'Elementary KPI Goals track Coos Bay’s Grades K–6 foundational attendance, reading and math proficiency, student growth, and 3rd–6th grade music enrollment. Metrics with published ODE Elementary (Grades K–5) Report Card data are pre-filled; local-only metrics can be entered in Edit Mode.',
  },
  'junior-high': {
    id: 'junior-high',
    tabLabel: 'Junior High',
    sectionTitle: 'Junior High KPI Goals',
    accentHex: '#1d4ed8',
    activeTabClass:
      'bg-white text-blue-700 shadow-[0_1px_3px_rgba(15,23,42,0.12),0_1px_1px_rgba(15,23,42,0.06)]',
    headerBgClass: 'bg-blue-50/70',
    headerBorderClass: 'border-blue-200',
    graphicUrl: `${import.meta.env.BASE_URL}assets/aistudio/Screenshot_2026-11-30_3.09.22_PM_4cfdf8cc.png`,
    overviewText:
      'Junior High KPI Goals track Coos Bay’s middle grades readiness across attendance, core class passing, reading/math/science proficiency, 8th grade Algebra 1 enrollment, and co-curricular participation. Metrics with published ODE Middle (Grades 6–8) Report Card data are pre-filled; local-only metrics are editable.',
  },
  'high-school': {
    id: 'high-school',
    tabLabel: 'High School',
    sectionTitle: 'High School KPI Goals',
    accentHex: '#6b21a8',
    activeTabClass:
      'bg-white text-purple-800 shadow-[0_1px_3px_rgba(15,23,42,0.12),0_1px_1px_rgba(15,23,42,0.06)]',
    headerBgClass: 'bg-purple-50/70',
    headerBorderClass: 'border-purple-200',
    graphicUrl: `${import.meta.env.BASE_URL}assets/aistudio/Screenshot_2026-11-30_3.09.34_PM_849127e0.png`,
    overviewText:
      'High School KPI Goals track Coos Bay’s Grades 9–12 attendance, Pre-ACT college readiness, AP & dual college credit enrollment, CTE concentrators, co-curricular involvement, and 9th grade on-track progress. Published ODE Grades 9–12 Report Card metrics are pre-filled; local metrics are editable.',
  },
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
      'Published directly in Oregon Report Card District Aggregate Media CSVs through 2021–22 (excluding COVID-waived 2019–20 and 2020–21). Beginning 2022–23, ODE shifted Report Card media reporting to K–12 regular attendance.',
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
      'Eligible K–12 students across the district who attend more than 90% of their enrolled days.',
    methodNote:
      'Published in ODE At-A-Glance Report Card District Aggregate Media CSVs starting with the 2022–23 school year.',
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
    methodNote:
      'Published in ODE Report Card & At-A-Glance District Aggregate Media CSVs (COVID-waived 2019–20 and 2020–21 left blank).',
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
    methodNote:
      'Published in ODE Report Card & At-A-Glance District Aggregate Media CSVs (COVID-waived 2019–20 and 2020–21 left blank).',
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
    methodNote:
      'Published in ODE Report Card Accountability Details (one decimal) and District Aggregate Media CSVs (COVID-waived 2019–20 left blank).',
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
    methodNote:
      'Aligned to each graduating school year from ODE Report Card Accountability Details and At-A-Glance Media CSVs (2024–25 cohort published in the 2025–26 Report Card).',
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
    methodNote:
      'Aligned to each fifth-year completion school year from ODE Report Card Accountability Details and At-A-Glance Media CSVs.',
    target: 95.4,
    targetStatus: 'Adopted',
  },
  {
    id: 'postsecondary-readiness',
    odeIndex: 7,
    group: 'District-selected',
    name: 'Postsecondary readiness',
    familyQuestion:
      'How many high school completers have already earned college credit or a qualifying exam score?',
    definition:
      'Five-year cohort completers who earned college dual credit, scored 3 or higher on an AP exam, or scored 4 or higher on an IB exam. Each qualifying student counts once.',
    methodNote:
      '2024–25 published ODE Report Card results: Coos Bay SD 9 (44.0%) and Oregon Statewide All Students (43.9%).',
    target: 58.1,
    targetStatus: 'Draft',
  },
];

// Official Coos Bay SD 9 (#1965) grade-band values extracted directly from
// ODE Accountability Details Report Card PDFs (2017-18 through 2025-26).
const EMPTY_10: (number | null)[] = Array.from({ length: 10 }, () => null);

export function buildLevelIndicators(): Record<LevelTabId, KpiIndicator[]> {
  return {
    elementary: [
      {
        id: 'elem-attendance',
        odeIndex: null,
        group: 'Elementary',
        name: 'Attendance',
        familyQuestion: 'What percentage of elementary students attend school regularly?',
        definition: 'The percentage of students attending school regularly.',
        whyImportant:
          'Good attendance is the foundation for learning. Students who are present more often learn more, stay engaged, and are more likely to succeed.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Elementary Grades K–5 Regular Attenders for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 90.0,
        targetStatus: 'Adopted',
        values: [75.1, 74.6, null, null, 44.7, 56.6, 64.9, 65.9, 69.4, null],
      },
      {
        id: 'elem-reading-proficiency',
        odeIndex: null,
        group: 'Elementary',
        name: 'Reading Proficiency',
        familyQuestion: 'What percentage of elementary students read at or above grade level?',
        definition: 'The percentage of students reading at or above grade level.',
        whyImportant:
          'Reading is the gateway to all learning. Strong readers build confidence, understand content better, and are prepared for future grades.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Elementary Grades K–5 English Language Arts Achievement for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [35.9, 37.7, null, null, 34.3, 29.8, 28.2, 32.3, 36.4, null],
      },
      {
        id: 'elem-reading-growth',
        odeIndex: null,
        group: 'Elementary',
        name: 'Reading Growth',
        familyQuestion: 'How much are elementary students growing in reading over time?',
        definition: 'Measures how much students grow in reading over time.',
        whyImportant:
          'Growth shows progress, not just performance. It ensures all students are improving, closing gaps, and reaching their full potential.',
        methodNote:
          'Coos Bay KPI target: 100% average growth / 50% above to well above average growth (chart threshold set to 50.0% above-to-well-above share). Not published in ODE Report Cards — enter local assessment values in Edit Mode.',
        target: 50.0,
        targetStatus: 'Adopted',
        targetGoalLabel: 'Coos Bay goal · 50.0% above-avg (100% avg)',
        values: [...EMPTY_10],
      },
      {
        id: 'elem-math-proficiency',
        odeIndex: null,
        group: 'Elementary',
        name: 'Math Proficiency',
        familyQuestion: 'What percentage of elementary students perform at or above grade level in math?',
        definition:
          'The percentage of students performing at or above grade level in math.',
        whyImportant:
          'Math skills build problem solvers. Strong math skills support critical thinking and prepare students for real-world success.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Elementary Grades K–5 Mathematics Achievement for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [32.9, 33.6, null, null, 26.8, 24.2, 22.0, 25.8, 27.8, null],
      },
      {
        id: 'elem-math-growth',
        odeIndex: null,
        group: 'Elementary',
        name: 'Math Growth',
        familyQuestion: 'How much are elementary students growing in math over time?',
        definition: 'Measures how much students grow in math over time.',
        whyImportant:
          'Growth ensures every student is moving forward. It helps us celebrate progress and provide support where it’s needed most.',
        methodNote:
          'Coos Bay KPI target: 100% average growth / 50% above to well above average growth (chart threshold set to 50.0% above-to-well-above share). Not published in ODE Report Cards — enter local assessment values in Edit Mode.',
        target: 50.0,
        targetStatus: 'Adopted',
        targetGoalLabel: 'Coos Bay goal · 50.0% above-avg (100% avg)',
        values: [...EMPTY_10],
      },
      {
        id: 'elem-music-enrollment',
        odeIndex: null,
        group: 'Elementary',
        name: 'Students Enrolled in Music (3–6)',
        familyQuestion: 'What percentage of 3rd–6th grade students are enrolled in music?',
        definition: 'The percentage of 3rd–6th grade students enrolled in music.',
        whyImportant:
          'Music builds well-rounded, confident learners. It supports creativity, community, and brain development while boosting engagement.',
        methodNote:
          'Local Coos Bay district indicator (not published in ODE Report Cards). 2023–24 through 2026–27 recorded at 100.0% enrollment; prior or future years are editable in Edit Mode.',
        target: 100.0,
        targetStatus: 'Adopted',
        values: [null, null, null, null, null, null, 100, 100, 100, 100],
      },
    ],
    'junior-high': [
      {
        id: 'jh-attendance',
        odeIndex: null,
        group: 'Junior High',
        name: 'Attendance',
        familyQuestion: 'What percentage of junior high students attend school regularly?',
        definition: 'The percentage of students attending school regularly.',
        whyImportant:
          'Good attendance is the foundation for learning. Students who are present more often learn more, stay engaged, and are more likely to succeed.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Middle Grades 6–8 Regular Attenders for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 90.0,
        targetStatus: 'Adopted',
        values: [77.1, 72.2, null, null, 53.4, 59.6, 63.1, 58.6, 62.7, null],
      },
      {
        id: 'jh-passing-rate',
        odeIndex: null,
        group: 'Junior High',
        name: 'Passing Rate',
        familyQuestion: 'What percentage of junior high students pass all core classes?',
        definition: 'The percentage of students passing all core classes.',
        whyImportant:
          'Passing classes builds confidence and momentum. It keeps students on track, reduces risk, and prepares them for high school success.',
        methodNote:
          'Local Coos Bay junior high indicator (not published in ODE Report Cards). Enter annual rates in Edit Mode.',
        target: 90.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'jh-reading-proficiency',
        odeIndex: null,
        group: 'Junior High',
        name: 'Reading Proficiency',
        familyQuestion: 'What percentage of junior high students read at or above grade level?',
        definition: 'The percentage of students reading at or above grade level.',
        whyImportant:
          'Strong readers think critically and learn more. Reading proficiency supports success in all subjects and future careers.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Middle Grades 6–8 English Language Arts Achievement for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [41.2, 43.4, null, null, 36.4, 38.2, 35.9, 36.6, 34.8, null],
      },
      {
        id: 'jh-math-proficiency',
        odeIndex: null,
        group: 'Junior High',
        name: 'Math Proficiency',
        familyQuestion: 'What percentage of junior high students perform at or above grade level in math?',
        definition:
          'The percentage of students performing at or above grade level in math.',
        whyImportant:
          'Math builds problem solvers and independent thinkers. Proficiency in math opens doors to advanced courses and future opportunities.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (Middle Grades 6–8 Mathematics Achievement for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [24.1, 25.9, null, null, 18.8, 18.7, 20.2, 21.3, 19.0, null],
      },
      {
        id: 'jh-science-proficiency',
        odeIndex: null,
        group: 'Junior High',
        name: 'Science Proficiency',
        familyQuestion: 'What percentage of junior high students perform at or above grade level in science?',
        definition:
          'The percentage of students performing at or above grade level in science.',
        whyImportant:
          'Science develops curiosity and real-world skills. It prepares students to understand the world and solve tomorrow’s challenges.',
        methodNote:
          'Not included in ODE Report Card Accountability Details or At-A-Glance CSVs. Enter annual values in Edit Mode.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'jh-algebra1-enrollment',
        odeIndex: null,
        group: 'Junior High',
        name: 'Algebra 1 Enrollment',
        familyQuestion: 'What percentage of 8th grade students are enrolled in Algebra 1?',
        definition: 'The percentage of 8th grade students enrolled in Algebra 1.',
        whyImportant:
          'Algebra 1 in 8th grade sets students up for success. It creates more high school math options and increases college and career readiness.',
        methodNote:
          'Local Coos Bay junior high indicator (not published in ODE Report Cards). Enter annual rates in Edit Mode.',
        target: 50.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'jh-cocurriculars',
        odeIndex: null,
        group: 'Junior High',
        name: 'Students Enrolled in Co-Curriculars',
        familyQuestion: 'What percentage of junior high students are enrolled in at least one co-curricular activity?',
        definition:
          'The percentage of students enrolled in at least one co-curricular activity.',
        whyImportant:
          'Activities build well-rounded, connected students. Co-curricular involvement boosts engagement, leadership, and school pride.',
        methodNote:
          'Local Coos Bay junior high indicator (not published in ODE Report Cards). Enter annual rates in Edit Mode.',
        target: 100.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
    ],
    'high-school': [
      {
        id: 'hs-attendance',
        odeIndex: null,
        group: 'High School',
        name: 'Attendance',
        familyQuestion: 'What percentage of high school students attend school regularly?',
        definition: 'The percentage of students attending school regularly.',
        whyImportant:
          'Good attendance is the foundation for success. Students who are present more often learn more, stay engaged, and are more likely to graduate.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details (High School Grades 9–12 Regular Attenders for Coos Bay SD 9). COVID-waived 2019–20 and 2020–21 left blank.',
        target: 90.0,
        targetStatus: 'Adopted',
        values: [62.2, 67.2, null, null, 51.4, 49.4, 59.0, 54.7, 58.9, null],
      },
      {
        id: 'hs-preact-reading',
        odeIndex: null,
        group: 'High School',
        name: 'Pre-ACT Reading Proficiency',
        familyQuestion: 'What percentage of students score proficient or above on Pre-ACT Reading?',
        definition:
          'The percentage of students scoring proficient or above on the Pre-ACT Reading assessment.',
        whyImportant:
          'Strong reading skills drive all learning. Reading proficiency improves comprehension, critical thinking, and future academic success.',
        methodNote:
          'Local Pre-ACT assessment (ODE Report Cards publish Grade 11 OSAS ELA rather than Pre-ACT). Enter Coos Bay Pre-ACT rates in Edit Mode.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-preact-math',
        odeIndex: null,
        group: 'High School',
        name: 'Pre-ACT Math Proficiency',
        familyQuestion: 'What percentage of students score proficient or above on Pre-ACT Math?',
        definition:
          'The percentage of students scoring proficient or above on the Pre-ACT Math assessment.',
        whyImportant:
          'Math proficiency builds confidence and opportunity. Strong math skills open doors to advanced courses and future careers.',
        methodNote:
          'Local Pre-ACT assessment (ODE Report Cards publish Grade 11 OSAS Math rather than Pre-ACT). Enter Coos Bay Pre-ACT rates in Edit Mode.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-preact-science',
        odeIndex: null,
        group: 'High School',
        name: 'Pre-ACT Science Proficiency',
        familyQuestion: 'What percentage of students score proficient or above on Pre-ACT Science?',
        definition:
          'The percentage of students scoring proficient or above on the Pre-ACT Science assessment.',
        whyImportant:
          'Science proficiency prepares students for the future. It fosters curiosity, problem-solving, and readiness for high school and beyond.',
        methodNote:
          'Local Pre-ACT assessment (not published in ODE Report Cards). Enter Coos Bay Pre-ACT rates in Edit Mode.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-ap-dual-credit',
        odeIndex: null,
        group: 'High School',
        name: 'AP & Dual College Enrollment',
        familyQuestion: 'What percentage of high school students enroll in an AP course or dual college credit opportunity?',
        definition:
          'The percentage of students enrolled in at least one AP course or dual college credit opportunity.',
        whyImportant:
          'Early college opportunities create a head start. It builds confidence, earns college credit, and prepares students for success.',
        methodNote:
          'Local enrollment indicator (not published in ODE Report Cards; distinct from 5-year Postsecondary readiness completion). Enter annual rates in Edit Mode.',
        target: 50.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-cte-concentrators',
        odeIndex: null,
        group: 'High School',
        name: 'CTE Concentrators',
        familyQuestion: 'What percentage of students earn 2 or more credits in a CTE program of study?',
        definition:
          'The percentage of students earning 2 or more credits in a CTE program of study.',
        whyImportant:
          'CTE builds career skills and real-world experience. It helps students explore passions and plan for the future.',
        methodNote:
          'Local/CTE concentrator indicator (not published in ODE Report Card Aggregate CSVs or Accountability Details PDFs). Enter annual rates in Edit Mode.',
        target: 50.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-cocurriculars',
        odeIndex: null,
        group: 'High School',
        name: 'Students Enrolled in Co-Curriculars',
        familyQuestion: 'What percentage of high school students are enrolled in at least one co-curricular activity?',
        definition:
          'The percentage of students enrolled in at least one co-curricular activity.',
        whyImportant:
          'Activities build well-rounded, connected students. Co-curricular involvement boosts engagement, leadership, and school pride.',
        methodNote:
          'Local Coos Bay high school indicator (not published in ODE Report Cards). Enter annual rates in Edit Mode.',
        target: 70.0,
        targetStatus: 'Adopted',
        values: [...EMPTY_10],
      },
      {
        id: 'hs-ninth-grade-ontrack',
        odeIndex: null,
        group: 'High School',
        name: '9th Grade On-Track Rate',
        familyQuestion: 'What percentage of 9th grade students earn sufficient credits and meet key milestones?',
        definition:
          'The percentage of 9th grade students earning sufficient credits and meeting key milestones.',
        whyImportant:
          'On-track in 9th grade sets the course for graduation. It helps students stay on pace, avoid risk, and graduate with options.',
        methodNote:
          'Pre-filled from ODE Report Card Accountability Details and Media CSVs for Coos Bay SD 9. COVID-waived 2019–20 left blank.',
        target: 95.0,
        targetStatus: 'Adopted',
        values: [79.7, 87.3, null, 63, 88.8, 90.5, 75.7, 81.5, 94.2, null],
      },
    ],
  };
}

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
      cycleLabel: '2017–18 to 2026–27 ODE Report Card',
      dashboardTitle: 'Key Performance Indicators',
      reviewDate: 'Data sourced exclusively from ODE Report Card (ode.state.or.us/data/ReportCard)',
      footerAttribution: districtShortName,
      sourcesIntro:
        'All historical rates reflect published Oregon Department of Education Report Card records (2017–18 through 2025–26). Click the green target band or dotted line on any chart to reveal the goal. Years waived during COVID-19 or pending publication are left blank.',
      comparisonNote:
        'Select Oregon Statewide (All Students), the median across other Oregon districts with exact published values, or any individual Oregon district.',
    },
    years: [...DEFAULT_YEARS],
    indicators: buildIndicatorsForDistrict(districtId),
    levelIndicators: buildLevelIndicators(),
    sources: DEFAULT_SOURCES.map((s) => ({ ...s })),
  };
}
