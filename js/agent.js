// agent.js — runs the agent and shows its working. Every step is a real step:
// read the sentence, look for a measured record, measure the miss, check the
// shape of the misses, then write it down. It stops out loud when it has to.

(function () {
  'use strict';

  const form = document.getElementById('form');
  const input = document.getElementById('claim');
  const go = document.getElementById('go');
  const agentEl = document.getElementById('agent');
  const resultEl = document.getElementById('result');
  const recordCard = document.getElementById('record-card');
  const recordEl = document.getElementById('record');

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GAP = still ? 0 : 260;

  const TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6.5 4.5 9.5 10.5 2.5"/></svg>';
  const CROSS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2 10 10 M10 2 2 10"/></svg>';

  const esc = s => String(s).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n2 = x => x.toFixed(2);
  const sign = x => (x > 0 ? '+' : '') + n2(x);

  // Short, spoken names, so a sentence reads like a sentence.
  const SHORT = { CPI: 'inflation', UNEMP: 'the unemployment rate',
                  RGDP: 'GDP growth', TBILL: 'the Treasury bill rate' };
  // "1997:01-2023:01" -> "1997 to 2023"
  const years = p => p.replace(/(\d{4}):\d\d-(\d{4}):\d\d/, '$1 to $2');

  let runId = 0;

  function step(html, kind) {
    const d = document.createElement('div');
    d.className = 'step ' + (kind || 'done');
    d.innerHTML = '<span class="dot">' + (kind === 'stop' ? CROSS : TICK) + '</span><span>' + html + '</span>';
    agentEl.appendChild(d);
  }

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function run(text) {
    const me = ++runId;
    agentEl.innerHTML = '';
    resultEl.innerHTML = '';
    recordCard.hidden = true;
    go.disabled = true;

    const alive = () => me === runId;
    const reading = read(text);

    // 1 — reading the sentence
    const bits = [];
    if (reading.subject) bits.push('about <b>' + esc(reading.subject) + '</b>');
    if (reading.claim !== null) bits.push('the number <b>' + esc(reading.claim) + '</b>');
    bits.push('looking <b>' + esc(horizonWords(reading.horizon)) + '</b>');
    step('Read your sentence: ' + (bits.join(', ') || 'nothing I recognise') + '.');
    await wait(GAP); if (!alive()) return;

    const out = assess(SPF, reading);

    if (!out.ok) {
      if (out.why === 'no-track-record') {
        step('Looked for a scored track record. <b>There isn\'t one.</b>', 'stop');
      } else {
        step('Found the track record, then checked how far ahead you asked.', 'done');
        await wait(GAP); if (!alive()) return;
        step('That is <b>further ahead than anyone measured</b>.', 'stop');
      }
      await wait(GAP); if (!alive()) return;
      step('Stopping here rather than making a number up.', 'stop');
      resultEl.innerHTML =
        '<div class="card refuse"><h2>No answer</h2>' +
        '<p class="big">' + esc(out.says) + '</p>' +
        '<p class="sub">Making up a range here would be exactly the thing this is built to catch.</p></div>';
      go.disabled = false;
      return;
    }

    const row = out.row;

    // 2 — the record
    step('Found the record: <b>' + esc(row.label) + '</b>, ' +
         '<b>' + row.n + ' forecasts</b>, ' + esc(years(row.period)) + '.');
    await wait(GAP); if (!alive()) return;

    // 3 — the miss
    step('At that distance they were off by <b>' + n2(row.mae) + ' points</b> on average.');
    await wait(GAP); if (!alive()) return;

    // 4 — the shape of the misses
    const t = out.tail || out.range.tail;
    step('Checked the shape of the misses: average/root-mean-square is <b>' +
         t.ratio.toFixed(2) + '</b>, where a bell curve gives ' + t.normal.toFixed(2) + '. ' +
         (t.fatter ? 'The big misses are <b>bigger than a bell curve allows</b>.'
                   : 'That sits inside a bell curve.'));
    await wait(GAP); if (!alive()) return;

    if (window.setMissSpread) window.setMissSpread(row.mae);

    if (out.kind === 'record-only') {
      step('You gave me no number, so there is nothing to put a range around.');
      resultEl.innerHTML =
        '<div class="card"><h2>' + esc(row.label) + ', ' + esc(out.horizonWords) + '</h2>' +
        '<p class="big">off by ' + n2(row.mae) + ' <span class="to">points, on average</span></p>' +
        '<p class="sub">Across ' + row.n + ' forecasts. Give me a number and I will put the ' +
        'measured miss around it.</p></div>';
      renderRecord(reading.variable, reading.horizon);
      go.disabled = false;
      return;
    }

    // 5 — the honest range
    const r = out.range;
    step('Put that miss around your number. <b>I am not changing the number.</b>');

    const lean = Math.abs(r.leaned) < 0.05 ? ''
      : '<p class="sub">On average they leaned ' +
        (r.leaned > 0 ? 'low — reality came in <b>above</b> the forecast' :
                        'high — reality came in <b>below</b> the forecast') +
        ' by ' + n2(Math.abs(r.leaned)) + ' points.</p>';

    const beat = r.beatsNoChangeBy == null ? '' :
      '<div class="card"><h2>Were they worth listening to?</h2>' +
      '<p class="big">' + r.beatsNoChangeBy + '% <span class="to">better than ' +
      'assuming nothing changes</span></p>' +
      '<p class="sub">' + (r.beatsNoChangeBy < 25
        ? 'At this distance the professionals barely beat doing no work at all.'
        : 'At this distance the professionals clearly beat doing no work at all.') +
      '</p></div>';

    // the bar: typical band inside the bad band
    const span = r.bad.hi - r.bad.lo;
    const pos = v => ((v - r.bad.lo) / span) * 100;
    const bar =
      '<div class="bar">' +
        '<i style="left:' + pos(r.typical.lo).toFixed(1) + '%;right:' +
          (100 - pos(r.typical.hi)).toFixed(1) + '%"></i>' +
        '<u style="left:calc(' + pos(r.claim).toFixed(1) + '% - 1.5px)"></u>' +
      '</div>' +
      '<div class="ticks"><span>' + n2(r.bad.lo) + '</span>' +
      '<span>you were told ' + n2(r.claim) + '</span>' +
      '<span>' + n2(r.bad.hi) + '</span></div>';

    resultEl.innerHTML =
      '<div class="card"><h2>An honest way to say it</h2>' +
      '<p class="big">' + n2(r.typical.lo) + ' <span class="to">to</span> ' + n2(r.typical.hi) + '</p>' +
      '<p class="sub">You were told <b>' + n2(r.claim) + '</b>. Forecasters aiming at ' +
      esc(SHORT[reading.variable] || r.label) + ' ' + esc(out.horizonWords) + ' missed by <b>' +
      n2(r.typical.miss) + ' points</b> on average, across <b>' + r.n + '</b> real forecasts. ' +
      'In their worst quarters they were out by <b>' + n2(r.bad.miss) + '</b>, which is where ' +
      n2(r.bad.lo) + ' to ' + n2(r.bad.hi) + ' comes from.</p>' +
      bar + lean + '</div>' +
      beat +
      '<div class="card"><h2>Read the range carefully</h2><p class="note">' +
      esc(t.says) + (t.fatter ? ' So treat the wider edge as real, not as a worst case that ' +
      'cannot happen — 2008 and 2020 are both inside this sample.' : '') +
      '</p></div>';

    renderRecord(reading.variable, reading.horizon);
    go.disabled = false;
  }

  function renderRecord(key, h) {
    const v = SPF.variables[key];
    let rows = '';
    for (let i = 1; i <= 5; i++) {
      const r = trackRecord(SPF, key, i);
      rows += '<tr' + (i === h ? ' class="you"' : '') + '>' +
        '<td>' + esc(horizonWords(i)) + '</td>' +
        '<td class="me">' + n2(r.mae) + '</td>' +
        '<td>' + n2(r.rmse) + '</td>' +
        '<td>' + sign(r.me) + '</td>' +
        '<td>' + (r.vs_nochange == null ? '—' : Math.round((1 - r.vs_nochange) * 100) + '%') + '</td>' +
        '</tr>';
    }
    recordEl.innerHTML =
      '<p class="note" style="margin-bottom:14px">' + esc(v.label) + ' — ' + v.n +
      ' forecasts, ' + esc(years(v.period)) + '. All figures in percentage points.</p>' +
      '<table><thead><tr><th>Looking</th><th>Average miss</th><th>RMS miss</th>' +
      '<th>Leaned</th><th>Beat no-change</th></tr></thead><tbody>' + rows + '</tbody></table>';
    recordCard.hidden = false;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    run(input.value);
  });

  document.querySelectorAll('.eg').forEach(b => {
    b.addEventListener('click', () => {
      input.value = b.textContent.trim();
      run(input.value);
    });
  });

  // Start with something on screen, so nobody meets a blank page.
  run(input.value);

  // Work with the connection off.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
