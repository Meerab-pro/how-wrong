// honest.js — turns a forecast into an honest range, using only measured error.
// Nothing here predicts anything. It only reports how wrong real forecasts were.

// For a normal bell curve, mean-absolute-error / root-mean-square-error is
// sqrt(2/pi). Lower than that means the big misses are bigger than a bell
// curve allows, so a tidy "two sigma" band understates the real risk.
const NORMAL_MAE_OVER_RMSE = Math.sqrt(2 / Math.PI); // 0.7979

// The survey asks for the current quarter and the next four. Nothing further.
const MAX_HORIZON = 5;

function variables(data) {
  return Object.keys(data.variables);
}

// The measured row for one variable at one horizon.
// h = 1 is the quarter you are standing in; h = 5 is four quarters ahead.
function trackRecord(data, key, h) {
  const v = data.variables[key];
  if (!v) throw new Error('no such variable: ' + key);
  if (!Number.isInteger(h)) throw new Error('horizon must be a whole number of quarters');
  if (h < 1 || h > MAX_HORIZON) return null; // honestly outside what was measured
  const row = v.rows.find(r => r.h === h);
  return row ? { ...row, label: v.label, units: v.units, n: v.n, period: v.period,
                 transformation: v.transformation } : null;
}

// Are the errors fatter-tailed than a bell curve?
function tailCheck(mae, rmse) {
  if (!(rmse > 0)) throw new Error('rmse must be positive');
  const ratio = mae / rmse;
  if (!Number.isFinite(ratio)) throw new Error('tail ratio is not a finite number');
  const fatter = ratio < NORMAL_MAE_OVER_RMSE;
  return {
    ratio,
    normal: NORMAL_MAE_OVER_RMSE,
    fatter,
    // How much wider the bad-case edge is than a bell curve would have drawn it.
    widenedBy: fatter ? NORMAL_MAE_OVER_RMSE / ratio : 1,
    says: fatter
      ? 'The big misses here are bigger than a bell curve allows. A neat two-sigma band would make this look safer than it was.'
      : 'The misses here sit inside what a bell curve allows.'
  };
}

// The honest range around a claim. The claim itself is left untouched:
// we do not move anybody's number, we only put the measured miss around it.
function honestRange(claim, row) {
  if (!Number.isFinite(claim)) throw new Error('claim must be a finite number');
  if (!row) throw new Error('no track record row');
  const tail = tailCheck(row.mae, row.rmse);
  const r = n => Math.round(n * 100) / 100;
  return {
    claim,
    typical: { lo: r(claim - row.mae), hi: r(claim + row.mae), miss: row.mae },
    bad:     { lo: r(claim - row.rmse), hi: r(claim + row.rmse), miss: row.rmse },
    leaned:  row.me, // did they lean high or low on average
    tail,
    n: row.n,
    period: row.period,
    label: row.label,
    units: row.units,
    // How much better than simply assuming nothing changes. 1.0 = no better.
    vsNoChange: row.vs_nochange,
    beatsNoChangeBy: row.vs_nochange == null ? null
      : Math.round((1 - row.vs_nochange) * 100)
  };
}

// Plain words for how far ahead a horizon is.
function horizonWords(h) {
  if (h === 1) return 'the quarter we are in now';
  if (h === 2) return 'one quarter ahead';
  return (h - 1) + ' quarters ahead';
}

// The whole job, end to end. Returns either an answer or a refusal.
// It refuses rather than guesses, and the refusal says why.
function assess(data, reading) {
  if (!reading || typeof reading !== 'object') throw new Error('nothing to assess');

  if (reading.variable === null) {
    return { ok: false, why: 'no-track-record',
      says: reading.subject
        ? 'I have no measured track record for ' + reading.subject + '. I will not invent a range for it.'
        : 'I could not tell what this forecast is about, so I will not put a range on it.',
      asked: reading.text };
  }

  const row = trackRecord(data, reading.variable, reading.horizon);
  if (!row) {
    return { ok: false, why: 'beyond-measured-horizon',
      says: 'The survey only ever asked for this quarter and the next four. '
          + 'Nobody measured how wrong these forecasters were that far out, so neither will I.',
      variable: reading.variable, horizon: reading.horizon, asked: reading.text };
  }

  if (reading.claim === null) {
    // No number given: still worth showing the track record on its own.
    return { ok: true, kind: 'record-only', row,
      horizonWords: horizonWords(reading.horizon),
      tail: tailCheck(row.mae, row.rmse), asked: reading.text };
  }

  return { ok: true, kind: 'range', row,
    horizonWords: horizonWords(reading.horizon),
    range: honestRange(reading.claim, row), asked: reading.text };
}

if (typeof module !== 'undefined') {
  module.exports = { NORMAL_MAE_OVER_RMSE, MAX_HORIZON, variables, trackRecord,
                     tailCheck, honestRange, horizonWords, assess };
}
