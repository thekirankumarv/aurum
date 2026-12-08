import assert from 'node:assert/strict';
import { changePct, ibjaHistory, inr, international, livePrice, parseIbja, pct, purityRatio, recalibrate, scaleTo, withGst, type Spot } from './price';

const html = `
<span id="lblGold999_AM">129053</span><span id="lblGold999_PM"></span>
<span id="lblGold916_AM">118213</span><span id="lblGold916_PM"></span>
<span id="lblGold750_AM">96790</span><span id="lblGold750_PM"></span>
<span id="lblGold585_AM">75496</span><span id="lblGold585_PM"></span>
<span id="lblSilver999_AM">157600</span><span id="lblSilver999_PM"></span>
<span id="lblPlatinum999_AM">48847</span><span id="lblPlatinum999_PM"></span>
<input id="HdnGold" value="{&quot;labels&quot;:[&quot;04/12/2026&quot;,&quot;07/12/2026&quot;],&quot;purity999&quot;:[125747,128945],&quot;purity916&quot;:[115184,118114]}" />
<input id="HdnSilver" value="{&quot;labels&quot;:[&quot;04/12/2026&quot;,&quot;07/12/2026&quot;],&quot;silverRate&quot;:[151276,157533]}" />
`;

const ibja = parseIbja(html)!;
assert.equal(ibja.session, 'AM');
assert.equal(ibja.gold['999'], 12905.3);
assert.equal(ibja.gold['585'], 7549.6);
assert.equal(ibja.silver, 157600);
assert.equal(ibja.platinum, 4884.7);
assert.deepEqual(ibja.history.dates, ['04/12/2026', '07/12/2026']);
assert.deepEqual(ibja.history.gold, [12574.7, 12894.5]);
assert.deepEqual(ibja.history.silver, [151276, 157533]);

const pm = parseIbja(html.replace('id="lblGold999_PM">', 'id="lblGold999_PM">130000'))!;
assert.equal(pm.session, 'PM');
assert.equal(pm.gold['999'], 13000);
assert.equal(pm.gold['916'], 11821.3);

assert.equal(parseIbja('<html>maintenance</html>'), null);

const spot: Spot = { gold: 3785, silver: 45.63, platinum: 1361, usdinr: 92.53 };
assert.ok(Math.abs(international(spot, 'gold') - (3785 * 92.53) / 31.1034768) < 1e-9);
assert.ok(Math.abs(international(spot, 'silver') - (45.63 * 92.53 * 1000) / 31.1034768) < 1e-9);

const cal = recalibrate(undefined, ibja, spot);
assert.ok(Math.abs(livePrice(cal, spot, 'gold') - 12905.3) < 1e-6, 'live equals IBJA at snapshot');
assert.ok(Math.abs(livePrice(cal, spot, 'silver') - 157600) < 1e-6);

const moved: Spot = { ...spot, gold: 3785 * 1.01 };
const kept = recalibrate(cal, ibja, moved);
assert.equal(kept.gold, cal.gold, 'same IBJA rate keeps factor');
assert.ok(Math.abs(livePrice(kept, moved, 'gold') - 12905.3 * 1.01) < 1e-6, 'live follows world price');
assert.notEqual(recalibrate(cal, pm, moved).gold, cal.gold, 'new IBJA rate re-snapshots');

assert.ok(Math.abs(purityRatio(ibja, '916') - 11821.3 / 12905.3) < 1e-12);
assert.ok(Math.abs(withGst(100, true) - 103) < 1e-9);
assert.equal(withGst(100, false), 100);
assert.ok(Math.abs(changePct(101, 100) - 1) < 1e-9);
assert.equal(changePct(5, 0), 0);

assert.equal(inr(0), '₹0');
assert.equal(inr(999.6), '₹1,000');
assert.equal(inr(12905.3), '₹12,905');
assert.equal(inr(157600), '₹1,57,600');
assert.equal(inr(12345678), '₹1,23,45,678');
assert.equal(inr(-36), '-₹36');
assert.equal(pct(0.284), '▲ 0.28%');
assert.equal(pct(-0.49), '▼ 0.49%');

assert.deepEqual(scaleTo([50, 100], 200), [100, 200]);
assert.deepEqual(scaleTo([], 5), []);

const h = ibjaHistory(ibja, 'gold');
assert.deepEqual(h.v, [12574.7, 12894.5]);
assert.equal(new Date(h.t[1]).getDate(), 7);
assert.equal(new Date(h.t[1]).getMonth(), 11);
assert.deepEqual(ibjaHistory({ ...ibja, history: { dates: ['01/01/2026'], gold: [], silver: [] } }, 'silver'), { t: [], v: [] });
console.log('price ok');
