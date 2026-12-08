import assert from 'node:assert/strict';
import { chart, quote, type Snapshot } from './quotes';
import { recalibrate, type Ibja, type Spot } from './price';

const ibja: Ibja = {
  session: 'AM',
  gold: { '999': 12900, '916': 11800, '750': 9675, '585': 7546 },
  silver: 157600,
  platinum: 4885,
  history: { dates: ['10/09/2026', '20/11/2026', '07/12/2026'], gold: [12000, 12500, 12800], silver: [150000, 155000, 156000] },
};
const spot: Spot = { gold: 3785, silver: 45.6, platinum: 1360, usdinr: 92.5 };
const at = new Date(2026, 11, 8, 14, 0).getTime();
const snap: Snapshot = {
  at,
  ibjaAt: at,
  spot: { ...spot, gold: spot.gold * 1.01 },
  ibja,
  cal: recalibrate(undefined, ibja, spot),
  intraday: { gold: { t: [at - 3600e3, at - 1800e3], v: [3700, 3740] } },
  platinumDaily: { t: [at - 40 * 864e5, at - 864e5], v: [1300, 1350] },
};

const q = quote(snap, 'gold');
assert.ok(Math.abs(q.price - 12900 * 1.01) < 1e-6);
assert.ok(Math.abs(quote(snap, 'silver').change) < 1e-9, 'no futures: change vs IBJA');
const withPrev = { ...snap, intraday: { gold: { t: [at], v: [3740], prev: 3700 } } };
assert.ok(Math.abs(quote(withPrev, 'gold').change - (3740 / 3700 - 1) * 100) < 1e-9, 'futures move vs previous close');
const q22 = quote(snap, 'gold', '916', true);
assert.ok(Math.abs(q22.price - 12900 * 1.01 * (11800 / 12900) * 1.03) < 1e-6);
assert.equal(quote(snap, 'silver', '916').ratio, 1, 'purity applies to gold only');

const d1 = chart(snap, 'gold', '1D');
assert.equal(d1.v.length, 3, 'live point appended');
assert.ok(Math.abs(d1.v[1] - q.price) < 1e-6, 'intraday scaled to live');
assert.equal(d1.t[2], at);
assert.equal(chart(snap, 'silver', '1D').v.length, 1, 'no intraday still yields the live point');

const m1 = chart(snap, 'gold', '1M');
assert.deepEqual(m1.v.slice(0, 2), [12500, 12800], 'drops points older than a month');
assert.equal(chart(snap, 'gold', '3M').v.length, 4);
const pt = chart(snap, 'platinum', '3M');
assert.equal(pt.v.length, 3);
assert.ok(Math.abs(pt.v[1] - quote(snap, 'platinum').price) < 1e-6);

console.log('quotes ok');
