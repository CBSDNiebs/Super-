import { odeDistrictData, type RateValue } from '../data/odeDistrictData';
import type { DashboardState, KpiIndicator, PeerSeries } from '../types/dashboard';

export function formatRate(value: RateValue | undefined): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${value.toFixed(1)}%`;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return '—';
}

export function getSortedPeerDistricts(excludeDistrictId: string): Array<[string, { name: string; rates: RateValue[][] }]> {
  return Object.entries(odeDistrictData.districts)
    .filter(([id]) => id !== excludeDistrictId)
    .sort((a, b) => a[1].name.localeCompare(b[1].name));
}

export function computeComparisonForIndicator(
  odeIndex: number | null,
  yearsCount: number,
  peerSelection: string,
  excludeDistrictId: string
): PeerSeries | null {
  if (odeIndex === null) {
    return {
      name:
        peerSelection === 'oregon-statewide'
          ? 'Oregon Statewide (All Students)'
          : peerSelection === 'median'
          ? 'Other districts’ median'
          : odeDistrictData.districts[peerSelection]?.name || 'Comparison district',
      rates: Array.from({ length: yearsCount }, () => null),
    };
  }

  if (peerSelection === 'oregon-statewide') {
    const rawRates = odeDistrictData.statewideAverages[odeIndex] || [];
    return {
      name: 'Oregon Statewide (All Students)',
      rates: Array.from({ length: yearsCount }, (_, y) => rawRates[y] ?? null),
    };
  }

  if (peerSelection !== 'median') {
    const district = odeDistrictData.districts[peerSelection];
    if (!district) return null;
    const rawRates = district.rates[odeIndex] || [];
    return {
      name: district.name,
      rates: Array.from({ length: yearsCount }, (_, y) => rawRates[y] ?? null),
    };
  }

  const peers = getSortedPeerDistricts(excludeDistrictId);
  const counts: number[] = [];
  const rates: RateValue[] = Array.from({ length: yearsCount }, (_, year) => {
    const exact = peers
      .map(([, district]) => district.rates[odeIndex]?.[year])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      .sort((a, b) => a - b);

    counts.push(exact.length);
    if (!exact.length) return null;

    const mid = Math.floor(exact.length / 2);
    const middleSum =
      Math.round(10 * exact[mid]) +
      Math.round(10 * exact[Math.floor((exact.length - 1) / 2)]);
    return Math.round(middleSum / 2) / 10;
  });

  return {
    name: 'Other districts’ median',
    rates,
    counts,
  };
}

export function computeIndicatorSummary(indicator: KpiIndicator, years: string[]) {
  let lastIndex = -1;
  for (let i = indicator.values.length - 1; i >= 0; i--) {
    if (indicator.values[i] !== null && Number.isFinite(indicator.values[i])) {
      lastIndex = i;
      break;
    }
  }

  const latest = lastIndex >= 0 ? indicator.values[lastIndex] : null;
  const previous = lastIndex > 0 ? indicator.values[lastIndex - 1] : null;
  const change =
    latest !== null && previous !== null ? latest - previous : null;
  const distance =
    latest !== null ? indicator.target - latest : null;

  const latestText =
    lastIndex < 0 || latest === null
      ? 'District result pending'
      : `${latest.toFixed(1)}% in ${years[lastIndex] ?? ''}`;

  const annualChangeText =
    change === null ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(1)}`;

  const gapText =
    distance === null
      ? '—'
      : Math.abs(distance) < 0.05
      ? 'At goal'
      : `${Math.abs(distance).toFixed(1)} ${distance > 0 ? 'below' : 'above'}`;

  return {
    lastIndex,
    latest,
    previous,
    change,
    distance,
    latestText,
    annualChangeText,
    gapText,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [122, 33, 29];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function interpolateResultColor(
  rate: number,
  target: number,
  goalColor: string,
  lowColor: string
): string {
  if (rate >= target) return goalColor;
  const [r, g, b] = hexToRgb(lowColor);
  const ratio = target > 0 ? Math.max(0, Math.min(1, rate / target)) : 0;
  const whiteMix = 0.4 * ratio;
  const nr = Math.round(r + (255 - r) * whiteMix);
  const ng = Math.round(g + (255 - g) * whiteMix);
  const nb = Math.round(b + (255 - b) * whiteMix);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

export function lightenResultColor(
  rate: number,
  target: number,
  goalColor: string,
  lowColor: string,
  whiteRatio: number
): string {
  const base = interpolateResultColor(rate, target, goalColor, lowColor);
  const match = base.match(/\d+/g);
  const [r, g, b] = match
    ? [Number(match[0]), Number(match[1]), Number(match[2])]
    : hexToRgb(base);
  const w = Math.max(0, Math.min(0.92, whiteRatio));
  const nr = Math.round(r + (255 - r) * w);
  const ng = Math.round(g + (255 - g) * w);
  const nb = Math.round(b + (255 - b) * w);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

export function exportDashboardToCsv(
  state: DashboardState,
  includeComparison: boolean,
  peerSelection: string,
  indicatorsOverride?: KpiIndicator[],
  tabSlug?: string
) {
  const exportList = indicatorsOverride || state.indicators;
  const targetColLabel = tabSlug && tabSlug !== 'pgts' ? 'Coos Bay KPI goal (%)' : '2029–30 statewide target (%)';

  const headers = [
    'Group',
    'Indicator',
    'Definition',
    ...state.years.map((year) => `${year} district rate (%)`),
    'Latest status',
    targetColLabel,
    'Target status',
  ];

  if (includeComparison) {
    headers.push(
      'Comparison',
      ...state.years.map((year) => `${year} comparison rate (%)`)
    );
  }

  const rows: string[][] = [headers];

  exportList.forEach((indicator) => {
    const summary = computeIndicatorSummary(indicator, state.years);
    const row: string[] = [
      indicator.group,
      indicator.name,
      indicator.definition,
      ...state.years.map((_, i) =>
        indicator.values[i] !== null && indicator.values[i] !== undefined
          ? String(indicator.values[i])
          : ''
      ),
      summary.latestText,
      indicator.target.toFixed(1),
      indicator.targetStatus,
    ];

    if (includeComparison) {
      const peer = computeComparisonForIndicator(
        indicator.odeIndex,
        state.years.length,
        peerSelection,
        state.metadata.districtId
      );
      row.push(
        peer?.name || '',
        ...state.years.map((_, y) =>
          peer?.rates[y] !== null && peer?.rates[y] !== undefined
            ? String(peer.rates[y])
            : ''
        )
      );
    }

    rows.push(row);
  });

  const csv = rows
    .map((row) =>
      row.map((val) => `"${String(val ?? '').replaceAll('"', '""')}"`).join(',')
    )
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = state.metadata.districtShortName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = tabSlug ? `-${tabSlug}` : '';
  link.href = url;
  link.download = `${slug || 'district'}${suffix}-kpis.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
