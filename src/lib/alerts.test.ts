import assert from 'node:assert/strict';
import { closeness, crossed, due, fire, stepTarget, toggle, type Alert } from './alerts';

const base: Alert = { id: 'a', metal: 'gold', purity: '916', cond: 'below', target: 11500, gst: false, on: true };
const alerts: Alert[] = [
  base,
  { ...base, id: 'b', metal: 'silver', purity: '999', cond: 'above', target: 160000 },
  { ...base, id: 'c', on: false },
  { ...base, id: 'd', firedAt: 1 },
];

assert.equal(crossed(base, 11500), true);
assert.equal(crossed(base, 11501), false);
assert.equal(crossed({ cond: 'above', target: 10 }, 10), true);

const prices: Record<string, number> = { gold: 11400, silver: 158000 };
assert.deepEqual(
  due(alerts, (a) => prices[a.metal]).map((a) => a.id),
  ['a'],
  'only armed, unfired, crossed alerts are due',
);
assert.deepEqual(
  due(alerts, () => undefined),
  [],
);

const fired = fire(alerts, ['a'], 42);
assert.equal(fired[0].on, false);
assert.equal(fired[0].firedAt, 42);
assert.equal(fired[1], alerts[1]);

const rearmed = toggle(fired, 'a');
assert.equal(rearmed[0].on, true);
assert.equal(rearmed[0].firedAt, undefined);

assert.equal(closeness(100, 100), 1);
assert.equal(closeness(100, 80), 0);
assert.ok(Math.abs(closeness(100, 96) - 0.5) < 1e-9);
assert.equal(closeness(0, 5), 0);

assert.equal(stepTarget(11854, 'below', 3), 11500);
assert.equal(stepTarget(158420, 'above', 1), 160000);

console.log('alerts ok');
