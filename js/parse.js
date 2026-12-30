// parse.js — the reading step. Turns a sentence somebody told you into
// { subject, variable, claim, horizon }. It is deliberately willing to
// answer "I don't know what this is", because that is the honest answer.

// Things the survey measured, and the words people actually use for them.
const SUBJECTS = [
  { variable: 'CPI',   name: 'inflation',
    words: ['inflation', 'cpi', 'consumer price', 'cost of living', 'prices rise', 'price rises'] },
  { variable: 'UNEMP', name: 'the unemployment rate',
    words: ['unemployment', 'jobless', 'out of work', 'jobs report'] },
  { variable: 'RGDP',  name: 'real GDP growth',
    words: ['gdp', 'growth', 'the economy grow', 'economic growth', 'recession', 'gnp'] },
  { variable: 'TBILL', name: 'the 3-month Treasury bill rate',
    words: ['treasury', 't-bill', 'tbill', 'interest rate', 'interest rates', 'rates',
            'the fed', 'fed rate', 'bill rate', 'short rate'] }
];

// Things people ask about that nobody keeps a measured forecast record for.
// Naming them is the point: this is where the agent says no.
const NO_RECORD = [
  { name: 'a single share price', words: ['stock', 'share price', 'shares', 'ticker', 'nasdaq',
      's&p', 'sp500', 'dow', 'equities', 'this company'] },
  { name: 'crypto', words: ['bitcoin', 'btc', 'ethereum', 'eth', 'crypto', 'coin', 'token'] },
  { name: 'house prices', words: ['house price', 'housing market', 'property price', 'real estate', 'rent'] },
  { name: 'gold', words: ['gold', 'silver', 'bullion'] },
  { name: 'a currency', words: ['dollar rate', 'exchange rate', 'forex', 'rupee', 'currency'] },
  { name: 'oil', words: ['oil price', 'crude', 'petrol', 'gas price'] }
];

function hit(text, words) {
  return words.some(w => text.includes(w));
}

// How far ahead, as a survey horizon. h = 1 is the quarter we are in.
function readHorizon(text) {
  const t = text;
  if (/\bthis quarter\b|\bright now\b|\bcurrently\b|\bthis month\b/.test(t)) return 1;
  if (/\bnext quarter\b|\bin (a|one) quarter\b|\bin 3 months\b|\bin three months\b/.test(t)) return 2;
  if (/\bin 6 months\b|\bin six months\b|\bhalf a year\b|\btwo quarters\b/.test(t)) return 3;
  if (/\bin 9 months\b|\bin nine months\b|\bthree quarters\b/.test(t)) return 4;
  if (/\bnext year\b|\bin (a|one) year\b|\bin 12 months\b|\bin twelve months\b|\bby next year\b|\bfour quarters\b|\bthis year\b/.test(t)) return 5;

  // Anything measured in years beyond one. Kept so assess() can refuse it.
  const yrs = t.match(/\bin (\d+|two|three|four|five|ten|twenty|thirty) years?\b/);
  if (yrs) {
    const word = { two: 2, three: 3, four: 4, five: 5, ten: 10, twenty: 20, thirty: 30 };
    const nYears = word[yrs[1]] !== undefined ? word[yrs[1]] : parseInt(yrs[1], 10);
    return 1 + nYears * 4;
  }
  if (/\b(\d+)\s*years?\b/.test(t)) {
    const n = parseInt(t.match(/\b(\d+)\s*years?\b/)[1], 10);
    if (n >= 1) return 1 + n * 4;
  }
  if (/\blong term\b|\bover time\b|\bdecade\b/.test(t)) return 41; // ten years: refused
  return 5; // "will be X" with no date: people almost always mean a year out
}

// The number being claimed. Percent signs, "percent", plain numbers.
function readClaim(text) {
  const m = text.match(/(-?\d+(?:\.\d+)?)\s*(?:%|percent|per cent|percentage points?|points?|pts?)/);
  if (m) return parseFloat(m[1]);
  // A bare number, but not one that is part of a date or a horizon phrase.
  const stripped = text
    .replace(/\b(in|next|over|for|after|within)\s+\d+\s*(years?|months?|quarters?|weeks?|days?)\b/g, ' ')
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    .replace(/\bq[1-4]\b/g, ' ');
  const b = stripped.match(/(-?\d+(?:\.\d+)?)/);
  return b ? parseFloat(b[1]) : null;
}

function read(text) {
  if (typeof text !== 'string') throw new Error('give me a sentence');
  const t = text.toLowerCase().trim();
  if (!t) return { text, subject: null, variable: null, claim: null, horizon: 5 };

  // Refuse first: if it names something with no track record, say so, even if
  // a word like "growth" or "rates" also appears in the sentence.
  for (const s of NO_RECORD) {
    if (hit(t, s.words)) {
      return { text, subject: s.name, variable: null, claim: readClaim(t), horizon: readHorizon(t) };
    }
  }
  for (const s of SUBJECTS) {
    if (hit(t, s.words)) {
      return { text, subject: s.name, variable: s.variable,
               claim: readClaim(t), horizon: readHorizon(t) };
    }
  }
  return { text, subject: null, variable: null, claim: readClaim(t), horizon: readHorizon(t) };
}

if (typeof module !== 'undefined') {
  module.exports = { SUBJECTS, NO_RECORD, read, readHorizon, readClaim };
}
