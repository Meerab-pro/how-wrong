const test = require('node:test');
const assert = require('node:assert');
const { SPF } = require('../js/data.js');
const H = require('../js/honest.js');
const P = require('../js/parse.js');

// ---------- the data is really the published data ----------

test('all four variables carry all five horizons', () => {
  const keys = H.variables(SPF);
  assert.deepStrictEqual(keys.sort(), ['CPI', 'RGDP', 'TBILL', 'UNEMP']);
  for (const k of keys) {
    const hs = SPF.variables[k].rows.map(r => r.h).sort();
    assert.deepStrictEqual(hs, [1, 2, 3, 4, 5], k + ' is missing a horizon');
  }
});

test('the forecast count is the sum of the four samples', () => {
  const sum = Object.values(SPF.variables).reduce((a, v) => a + v.n, 0);
  assert.strictEqual(sum, SPF.total_forecasts);
  assert.strictEqual(SPF.total_forecasts, 563);
});

// Literal values copied by hand out of the Philadelphia Fed's Table 1A,
// Latest Vintage. If a regenerate ever changes them, this fails loudly.
test('numbers match the published table', () => {
  const cpi = H.trackRecord(SPF, 'CPI', 5);
  assert.strictEqual(cpi.mae, 1.68);
  assert.strictEqual(cpi.rmse, 2.46);
  assert.strictEqual(cpi.n, 105);
  assert.strictEqual(cpi.period, '1997:01-2023:01');

  const tb = H.trackRecord(SPF, 'TBILL', 5);
  assert.strictEqual(tb.mae, 1.07);
  assert.strictEqual(tb.vs_nochange, 0.91);
  assert.strictEqual(tb.n, 153);

  assert.strictEqual(H.trackRecord(SPF, 'RGDP', 5).mae, 2.15);
  assert.strictEqual(H.trackRecord(SPF, 'UNEMP', 5).mae, 0.70);
});

test('forecasts get worse the further ahead they look', () => {
  for (const k of H.variables(SPF)) {
    const near = H.trackRecord(SPF, k, 1).mae;
    const far = H.trackRecord(SPF, k, 5).mae;
    assert.ok(far > near, k + ': four quarters out should be worse than this quarter');
  }
});

test('the professionals were never worse than assuming no change', () => {
  for (const k of H.variables(SPF)) {
    for (let h = 1; h <= 5; h++) {
      const v = H.trackRecord(SPF, k, h).vs_nochange;
      if (v != null) assert.ok(v <= 1, k + ' h=' + h + ' beat ratio above 1');
    }
  }
});

// ---------- the fat-tail finding ----------

test('a bell curve expects mean miss / rms miss to be 0.798', () => {
  assert.ok(Math.abs(H.NORMAL_MAE_OVER_RMSE - 0.7979) < 0.0005);
});

test('every variable has fatter tails than a bell curve four quarters out', () => {
  for (const k of H.variables(SPF)) {
    const r = H.trackRecord(SPF, k, 5);
    const t = H.tailCheck(r.mae, r.rmse);
    assert.ok(t.fatter, k + ' unexpectedly sits inside a bell curve');
    assert.ok(t.widenedBy > 1);
  }
});

test('tailCheck refuses an impossible rms', () => {
  assert.throws(() => H.tailCheck(1, 0), /positive/);
});

// ---------- the honest range ----------

test('a 3% inflation claim a year out becomes 1.32 to 4.68', () => {
  const row = H.trackRecord(SPF, 'CPI', 5);
  const r = H.honestRange(3, row);
  assert.strictEqual(r.typical.lo, 1.32);
  assert.strictEqual(r.typical.hi, 4.68);
  assert.strictEqual(r.bad.lo, 0.54);
  assert.strictEqual(r.bad.hi, 5.46);
  assert.strictEqual(r.n, 105);
});

test('the claim itself is never moved', () => {
  for (const k of H.variables(SPF)) {
    for (let h = 1; h <= 5; h++) {
      const r = H.honestRange(2.5, H.trackRecord(SPF, k, h));
      assert.strictEqual(r.claim, 2.5, 'the agent edited the number it was given');
    }
  }
});

test('the range is never zero wide — it always admits error', () => {
  for (const k of H.variables(SPF)) {
    for (let h = 1; h <= 5; h++) {
      const r = H.honestRange(3, H.trackRecord(SPF, k, h));
      assert.ok(r.typical.hi - r.typical.lo > 0, k + ' h=' + h + ' claimed a perfect forecast');
      assert.ok(r.bad.hi - r.bad.lo >= r.typical.hi - r.typical.lo);
    }
  }
});

test('honestRange rejects nonsense input', () => {
  assert.throws(() => H.honestRange(NaN, H.trackRecord(SPF, 'CPI', 1)), /finite/);
  assert.throws(() => H.honestRange(3, null), /track record/);
});

// ---------- reading a sentence ----------

test('reads inflation, the number and the year', () => {
  const r = P.read('They said inflation will be 3% next year');
  assert.strictEqual(r.variable, 'CPI');
  assert.strictEqual(r.claim, 3);
  assert.strictEqual(r.horizon, 5);
});

test('reads a nearer horizon', () => {
  assert.strictEqual(P.read('unemployment will be 4.5% next quarter').horizon, 2);
  assert.strictEqual(P.read('unemployment is 4.5% this quarter').horizon, 1);
  assert.strictEqual(P.read('rates hit 3% in 6 months').horizon, 3);
});

test('does not mistake a date for the forecast', () => {
  const r = P.read('inflation will be 2.4% in 2027');
  assert.strictEqual(r.claim, 2.4);
});

test('a horizon phrase is not read as the claim', () => {
  const r = P.read('GDP growth in 2 years');
  assert.strictEqual(r.claim, null, 'read "2 years" as the forecast value');
});

// ---------- where it refuses ----------

test('refuses crypto by name', () => {
  const out = H.assess(SPF, P.read('bitcoin will hit 200000 next year'));
  assert.strictEqual(out.ok, false);
  assert.strictEqual(out.why, 'no-track-record');
  assert.match(out.says, /crypto/);
  assert.strictEqual(out.range, undefined);
});

test('refuses single shares and house prices', () => {
  for (const s of ['this stock will double next year', 'house prices will rise 10% next year']) {
    const out = H.assess(SPF, P.read(s));
    assert.strictEqual(out.ok, false, s);
    assert.strictEqual(out.range, undefined);
  }
});

test('a share forecast that also says "growth" is still refused', () => {
  const out = H.assess(SPF, P.read('the S&P will see 10% growth next year'));
  assert.strictEqual(out.ok, false);
  assert.match(out.says, /share price/);
});

test('refuses to look further ahead than anyone measured', () => {
  const out = H.assess(SPF, P.read('inflation will be 3% in 10 years'));
  assert.strictEqual(out.ok, false);
  assert.strictEqual(out.why, 'beyond-measured-horizon');
  assert.strictEqual(out.range, undefined);
});

test('with no number it shows the record and no range', () => {
  const out = H.assess(SPF, P.read('what about inflation next year'));
  assert.strictEqual(out.ok, true);
  assert.strictEqual(out.kind, 'record-only');
  assert.strictEqual(out.range, undefined);
});

// ---------- the honesty guarantee ----------

test('the agent never produces a prediction of its own', () => {
  const sentences = [
    'inflation will be 3% next year', 'unemployment will be 4% next quarter',
    'GDP growth will be 2% next year', 'rates will be 5% in 6 months',
    'bitcoin will hit 200000 next year', 'inflation will be 3% in 10 years',
    'what about inflation next year', 'the economy', ''
  ];
  const banned = /\bwe (predict|forecast|expect)\b|\bwill (be|hit|reach)\b|\bour forecast\b|\bguarantee/i;
  for (const s of sentences) {
    const out = H.assess(SPF, P.read(s));
    const text = JSON.stringify({ says: out.says, horizonWords: out.horizonWords, tail: out.tail });
    assert.ok(!banned.test(text),
      'the agent spoke like a forecaster for: ' + JSON.stringify(s) + ' -> ' + text);
  }
});

test('a refusal never carries a range, and an answer always carries its sample size', () => {
  const sentences = ['inflation will be 3% next year', 'bitcoin doubles next year',
                     'gold will be 3000 next year', 'unemployment 4% next quarter',
                     'inflation will be 3% in 10 years'];
  for (const s of sentences) {
    const out = H.assess(SPF, P.read(s));
    if (out.ok === false) assert.strictEqual(out.range, undefined, s);
    if (out.ok && out.kind === 'range') {
      assert.ok(out.range.n > 0, s + ' gave a range with no forecasts behind it');
      assert.ok(out.range.period, s + ' gave a range with no sample period');
    }
  }
});

test('assess rejects being handed nothing', () => {
  assert.throws(() => H.assess(SPF, null), /nothing to assess/);
});
