export type MetalId = 'gold' | 'silver' | 'platinum';
export type Purity = '999' | '916' | '750' | '585';
export type Session = 'AM' | 'PM';

export const METALS: MetalId[] = ['gold', 'silver', 'platinum'];
export const PURITIES: Purity[] = ['999', '916', '750', '585'];
export const KARAT: Record<Purity, string> = { '999': '24K', '916': '22K', '750': '18K', '585': '14K' };
export const GRAMS_PER_OZ = 31.1034768;
export const GST = 0.03;

export const META: Record<MetalId, { name: string; symbol: string; unit: string; perUnitGrams: number }> = {
  gold: { name: 'Gold', symbol: 'Au', unit: 'per gram', perUnitGrams: 1 },
  silver: { name: 'Silver', symbol: 'Ag', unit: 'per kg', perUnitGrams: 1000 },
  platinum: { name: 'Platinum', symbol: 'Pt', unit: 'per gram', perUnitGrams: 1 },
};

export type Ibja = {
  session: Session;
  gold: Record<Purity, number>;
  silver: number;
  platinum: number;
  history: { dates: string[]; gold: number[]; silver: number[] };
};

export type Spot = Record<MetalId, number> & { usdinr: number };
export type Calibration = Record<MetalId, { ibja: number; factor: number }>;

function label(html: string, id: string) {
  const m = html.match(new RegExp(`id="${id}">([0-9.]+)`));
  return m ? Number(m[1]) : 0;
}

function hidden(html: string, id: string): Record<string, unknown[]> | null {
  const m = html.match(new RegExp(`id="${id}" value="([^"]*)"`));
  if (!m) return null;
  try {
    return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  } catch {
    return null;
  }
}

// IBJA publishes gold and platinum per 10 g and silver per kg; PM rates replace AM once out.
export function parseIbja(html: string): Ibja | null {
  const pick = (id: string) => label(html, `${id}_PM`) || label(html, `${id}_AM`);
  const session: Session = label(html, 'lblGold999_PM') ? 'PM' : 'AM';
  const gold = Object.fromEntries(PURITIES.map((p) => [p, pick(`lblGold${p}`) / 10])) as Record<Purity, number>;
  const silver = pick('lblSilver999');
  const platinum = pick('lblPlatinum999') / 10;
  if (!gold['999'] || !silver || !platinum) return null;
  const g = hidden(html, 'HdnGold');
  const s = hidden(html, 'HdnSilver');
  const dates = (g?.labels as string[] | undefined) ?? [];
  return {
    session,
    gold,
    silver,
    platinum,
    history: {
      dates,
      gold: ((g?.purity999 as number[] | undefined) ?? []).map((v) => v / 10),
      silver: (s?.silverRate as number[] | undefined) ?? [],
    },
  };
}

export function ibjaPrice(ibja: Ibja, metal: MetalId) {
  return metal === 'gold' ? ibja.gold['999'] : ibja[metal];
}

export function international(spot: Spot, metal: MetalId) {
  return (spot[metal] * spot.usdinr * META[metal].perUnitGrams) / GRAMS_PER_OZ;
}

// The factor (duty, premium) is re-snapshotted only when IBJA publishes a new rate, so the price keeps moving with the world market between fixes.
export function recalibrate(prev: Calibration | undefined, ibja: Ibja, spot: Spot): Calibration {
  const next = {} as Calibration;
  for (const m of METALS) {
    const rate = ibjaPrice(ibja, m);
    const old = prev?.[m];
    next[m] = old && old.ibja === rate && old.factor > 0 ? old : { ibja: rate, factor: rate / international(spot, m) };
  }
  return next;
}

export function livePrice(cal: Calibration, spot: Spot, metal: MetalId) {
  return international(spot, metal) * cal[metal].factor;
}

export function purityRatio(ibja: Ibja, purity: Purity) {
  return ibja.gold[purity] / ibja.gold['999'];
}

export function withGst(n: number, on: boolean) {
  return on ? n * (1 + GST) : n;
}

export function changePct(now: number, ref: number) {
  return ref ? ((now - ref) / ref) * 100 : 0;
}

export function inr(n: number) {
  const neg = n < 0;
  const s = String(Math.round(Math.abs(n)));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (neg ? '-₹' : '₹') + (rest ? rest + ',' + last3 : last3);
}

export function pct(n: number) {
  return (n >= 0 ? '▲ ' : '▼ ') + Math.abs(n).toFixed(2) + '%';
}

export function scaleTo(series: number[], last: number) {
  const end = series[series.length - 1];
  return end ? series.map((v) => (v / end) * last) : series;
}

export function ibjaHistory(ibja: Ibja, metal: 'gold' | 'silver') {
  const v = ibja.history[metal];
  const t = ibja.history.dates.map((d) => {
    const [dd, mm, yyyy] = d.split('/').map(Number);
    return new Date(yyyy, mm - 1, dd).getTime();
  });
  const n = Math.min(t.length, v.length);
  return { t: t.slice(0, n), v: v.slice(0, n) };
}
