import { create } from 'zustand';
import { readPrefs, writePrefs } from './prefs';
import { METALS, recalibrate } from './price';
import type { Snapshot } from './quotes';
import { fetchIbja, fetchSeries, fetchSpot } from './sources';

export type Status = 'loading' | 'live' | 'offline';

const FILE = 'aurum.market.json';
const FULL_EVERY = 10 * 60 * 1000;

function restore(): Snapshot | null {
  const s = readPrefs(FILE) as Partial<Snapshot>;
  return s.spot && s.ibja && s.cal ? (s as Snapshot) : null;
}

export const useMarket = create<{ snap: Snapshot | null; status: Status; refreshing: boolean }>(() => ({
  snap: restore(),
  status: 'loading',
  refreshing: false,
}));

const listeners: ((s: Snapshot) => void)[] = [];
export function onSnapshot(fn: (s: Snapshot) => void) {
  listeners.push(fn);
}

let inflight: Promise<void> | null = null;
let lastFull = 0;

export function refresh(full = false) {
  inflight ??= load(full).finally(() => (inflight = null));
  return inflight;
}

async function load(forceFull: boolean) {
  const prev = useMarket.getState().snap;
  const full = forceFull || !prev || Date.now() - lastFull > FULL_EVERY;
  if (full) lastFull = Date.now();
  useMarket.setState({ refreshing: true });
  try {
    const [spot, fresh] = await Promise.all([fetchSpot(), full ? fetchIbja().catch(() => null) : Promise.resolve(null)]);
    const ibja = fresh ?? prev?.ibja;
    if (!ibja) throw new Error('IBJA unavailable');
    const cal = recalibrate(prev?.cal, ibja, spot);
    let intraday = prev?.intraday ?? {};
    let platinumDaily = prev?.platinumDaily;
    if (full) {
      const got = await Promise.allSettled(METALS.map((m) => fetchSeries(m, '1d')));
      intraday = Object.fromEntries(METALS.map((m, i) => [m, got[i].status === 'fulfilled' ? got[i].value : intraday[m]]));
      platinumDaily = (await fetchSeries('platinum', '3mo').catch(() => undefined)) ?? platinumDaily;
    }
    const snap: Snapshot = { at: Date.now(), ibjaAt: fresh ? Date.now() : (prev?.ibjaAt ?? 0), spot, ibja, cal, intraday, platinumDaily };
    writePrefs(FILE, snap);
    useMarket.setState({ snap, status: 'live' });
    listeners.forEach((fn) => fn(snap));
  } catch {
    useMarket.setState({ status: 'offline' });
  } finally {
    useMarket.setState({ refreshing: false });
  }
}
