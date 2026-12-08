import { parseIbja, type Ibja, type MetalId, type Spot } from './price';

const UA = { 'User-Agent': 'Mozilla/5.0' };
const SWISSQUOTE = 'https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument';
const YAHOO = 'https://query1.finance.yahoo.com/v8/finance/chart';
const IBJA = 'https://ibjarates.com/';

const SPOT_CODE: Record<MetalId, string> = { gold: 'XAU', silver: 'XAG', platinum: 'XPT' };
export const FUTURES: Record<MetalId, string> = { gold: 'GC=F', silver: 'SI=F', platinum: 'PL=F' };

export type Series = { t: number[]; v: number[]; prev?: number };

export function parseSwissquote(json: unknown) {
  const q = (json as { spreadProfilePrices: { bid: number; ask: number }[] }[])[0].spreadProfilePrices[0];
  const mid = (q.bid + q.ask) / 2;
  if (!(mid > 0)) throw new Error('bad quote');
  return mid;
}

export function parseYahoo(json: unknown): Series {
  const r = (
    json as { chart: { result: { meta?: { chartPreviousClose?: number }; timestamp?: number[]; indicators: { quote: { close: (number | null)[] }[] } }[] } }
  ).chart.result[0];
  const t: number[] = [];
  const v: number[] = [];
  (r.timestamp ?? []).forEach((ts, i) => {
    const c = r.indicators.quote[0].close[i];
    if (c != null) {
      t.push(ts * 1000);
      v.push(c);
    }
  });
  const prev = r.meta?.chartPreviousClose;
  return prev ? { t, v, prev } : { t, v };
}

export function yahooPrice(json: unknown) {
  return (json as { chart: { result: { meta: { regularMarketPrice: number } }[] } }).chart.result[0].meta.regularMarketPrice;
}

async function get(url: string, timeout = 10000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, { headers: UA, signal: ctl.signal });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchSpot(): Promise<Spot> {
  const [gold, silver, platinum, fx] = await Promise.all([
    ...(['gold', 'silver', 'platinum'] as MetalId[]).map(async (m) => parseSwissquote(JSON.parse(await get(`${SWISSQUOTE}/${SPOT_CODE[m]}/USD`)))),
    get(`${YAHOO}/USDINR=X`).then((t) => yahooPrice(JSON.parse(t))),
  ]);
  return { gold, silver, platinum, usdinr: fx };
}

export async function fetchIbja(): Promise<Ibja | null> {
  return parseIbja(await get(IBJA, 15000));
}

export async function fetchSeries(metal: MetalId, range: '1d' | '3mo'): Promise<Series> {
  const interval = range === '1d' ? '15m' : '1d';
  return parseYahoo(JSON.parse(await get(`${YAHOO}/${FUTURES[metal]}?range=${range}&interval=${interval}`)));
}
