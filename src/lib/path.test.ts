import assert from 'node:assert/strict';
import { nearest, plot, yFor } from './path';

const p = plot([10, 20, 15], 100, 50, 5);
assert.deepEqual(p.xs, [0, 50, 100]);
assert.deepEqual(p.ys, [45, 5, 25]);
assert.equal(p.line, 'M0.0,45.0 L50.0,5.0 L100.0,25.0');
assert.ok(p.area.endsWith('L100,50 L0,50 Z'));
assert.ok(Math.abs(p.length - (Math.hypot(50, 40) + Math.hypot(50, 20))) < 1e-9);
assert.equal(yFor(p, 20, 50, 5), 5);
assert.equal(yFor(p, 999, 50, 5), 5, 'clamped to range');

const flat = plot([7, 7], 10, 20);
assert.deepEqual(flat.ys, [10, 10]);
const one = plot([7], 10, 20);
assert.equal(one.line, 'M0,10.0 L10.0,10.0');
assert.equal(plot([], 10, 10).line, '');

assert.equal(nearest(5, 0), 0);
assert.equal(nearest(5, 1.4), 4);
assert.equal(nearest(5, 0.5), 2);

console.log('path ok');
