# How Wrong

Every finance tool shows you a forecast. This one shows you the last ones' report card.

Paste a forecast somebody gave you about money — *"inflation will be 3% next year"* —
and an agent scores it against **563 real forecasts** made by professional economists
and graded against what the economy actually did. It hands back an honest range
instead of a prediction, and refuses when there is nothing measured to go on.

## The number

Across 105 real forecasts from 1997 to 2023, professional forecasters aiming at US
inflation **one year ahead were off by 1.68 percentage points on average** — and beat
simply assuming nothing changes by only **19%**.

## What it found that we didn't expect

For a normal bell curve, mean absolute error divided by root-mean-square error is
always **0.798**. In this data it is lower for all four variables a year out:

| | average miss | RMS miss | ratio |
|---|---|---|---|
| Inflation | 1.68 | 2.46 | 0.68 |
| Treasury bill | 1.07 | 1.45 | 0.74 |
| Unemployment | 0.70 | 1.25 | 0.56 |
| GDP growth | 2.15 | 4.35 | 0.49 |

Lower than 0.798 means the big misses are **bigger than a bell curve allows**. So the
tidy two-sigma band that finance tools like to draw makes these forecasts look safer
than they were. The agent reports that instead of hiding it.

## Where it refuses

- **No scored record** — a single share, crypto, gold, housing, oil, a currency. It
  says so and stops rather than inventing a range.
- **Beyond four quarters** — the survey never asked further ahead, so neither does it.
  A ten-year claim gets a refusal, not a wider range.
- **It is not advice** and has no opinion on what you should do with your money.

## How AI is used

Two parts, neither of which invents a number.

1. **Reading** — a classifier over your sentence: what the forecast is about, the
   figure claimed (without mistaking a date or a horizon for it), and how far ahead.
2. **Uncertainty** — instead of modelling the economy, it models *forecast error*:
   how wrong a forecast of this kind at this distance has actually been, plus the
   tail diagnostic above.

All of it runs in your browser. Nothing you type is sent anywhere, and it works
offline.

## Data

Every figure is read straight out of **Error Statistics for the Survey of Professional
Forecasters**, Real-Time Data Research Center, Federal Reserve Bank of Philadelphia
(author Tom Stark, released 22 August 2025), "Latest Vintage" table, longest available
sample per variable. Outcomes from the Bureau of Labor Statistics and the BEA.
The Philadelphia Fed paused updating these statistics after the 2025 federal
government shutdown, so that release is the newest there is. Figures are for the
United States.

## Running it

No build step, no libraries, no keys.

```
python3 -m http.server 8000
```

Tests:

```
node --test tests/
```

24 unit tests, including one that fails if any answer the agent gives ever starts
talking like a forecaster ("we predict", "we expect", "will be", "will hit",
"guarantee"), and one that checks the parsed numbers against the published table.
A separate headless-browser suite runs 26 checks on each of two screen sizes.

## Honest credits

The idea and the code were produced with AI assistance (Claude Code). The data was
not generated — it was downloaded from the Philadelphia Fed and parsed, and the tests
verify the parsed values against the published tables. No user testing has been done.
