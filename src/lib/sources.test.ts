import assert from 'node:assert/strict';
import { parseSwissquote, parseYahoo, yahooPrice } from './sources';

assert.equal(parseSwissquote([{ spreadProfilePrices: [{ bid: 3784, ask: 3786 }] }]), 3785);
assert.throws(() => parseSwissquote([{ spreadProfilePrices: [{ bid: 0, ask: 0 }] }]));

const chart = {
  chart: {
    result: [
      {
        meta: { regularMarketPrice: 92.53, chartPreviousClose: 2 },
        timestamp: [100, 200, 300],
        indicators: { quote: [{ close: [1, null, 3] }] },
      },
    ],
  },
};
assert.deepEqual(parseYahoo(chart), { t: [100000, 300000], v: [1, 3], prev: 2 });
assert.equal(yahooPrice(chart), 92.53);
assert.deepEqual(parseYahoo({ chart: { result: [{ indicators: { quote: [{ close: [] }] } }] } }), { t: [], v: [] });

console.log('sources ok');
