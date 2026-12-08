import {
  changePct,
  ibjaHistory,
  ibjaPrice,
  livePrice,
  purityRatio,
  scaleTo,
  withGst,
  type Calibration,
  type Ibja,
  type MetalId,
  type Purity,
  type Spot,
} from './price';
import type { Series } from './sources';

export type Snapshot = {
  at: number;
  ibjaAt: number;
  spot: Spot;
  ibja: Ibja;
  cal: Calibration;
  intraday: Partial<Record<MetalId, Series>>;
  platinumDaily?: Series;
};
export type Range = '1D' | '1M' | '3M';

// Today's move of the world market (futures vs previous close); IBJA itself is calibrated to, so it can't show a change.
export function dayChange(snap: Snapshot, metal: MetalId) {
  const s = snap.intraday[metal];
  return s?.prev && s.v.length ? changePct(s.v[s.v.length - 1], s.prev) : undefined;
}

export type Quote = { price: number; ibja: number; change: number; ratio: number };

export function quote(snap: Snapshot, metal: MetalId, purity: Purity = '999', gst = false): Quote {
  const ratio = metal === 'gold' ? purityRatio(snap.ibja, purity) : 1;
  const price = withGst(livePrice(snap.cal, snap.spot, metal) * ratio, gst);
  const ibja = withGst(ibjaPrice(snap.ibja, metal) * ratio, gst);
  return { price, ibja, change: dayChange(snap, metal) ?? changePct(price, ibja), ratio };
}

const DAY = 24 * 3600 * 1000;

export function chart(snap: Snapshot, metal: MetalId, range: Range, purity: Purity = '999', gst = false): Series {
  const q = quote(snap, metal, purity, gst);
  let s: Series;
  if (range === '1D') {
    const raw = snap.intraday[metal] ?? { t: [], v: [] };
    s = { t: raw.t, v: scaleTo(raw.v, q.price) };
  } else {
    const daily =
      metal === 'platinum'
        ? { t: snap.platinumDaily?.t ?? [], v: scaleTo(snap.platinumDaily?.v ?? [], q.price) }
        : (() => {
            const h = ibjaHistory(snap.ibja, metal);
            return { t: h.t, v: h.v.map((v) => withGst(v * q.ratio, gst)) };
          })();
    const from = snap.at - (range === '1M' ? 31 : 92) * DAY;
    const keep = daily.t.map((t, i) => (t >= from ? i : -1)).filter((i) => i >= 0);
    s = { t: keep.map((i) => daily.t[i]), v: keep.map((i) => daily.v[i]) };
  }
  if (!s.v.length || snap.at > s.t[s.t.length - 1]) s = { t: [...s.t, snap.at], v: [...s.v, q.price] };
  return s;
}
