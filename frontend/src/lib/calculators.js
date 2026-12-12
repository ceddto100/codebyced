// Pure formula functions for the App Hub calculators.
// No React, no DOM: everything here is unit-tested in calculators.test.js.

/* ------------------------------------------------------------------ */
/* Automation ROI                                                       */
/* ------------------------------------------------------------------ */

/**
 * @param {{hoursPerWeek:number, people:number, hourlyCost:number,
 *          automationPct:number, setupCost:number, monthlyCost:number}} input
 */
export function calculateAutomationRoi({
  hoursPerWeek,
  people,
  hourlyCost,
  automationPct,
  setupCost,
  monthlyCost,
}) {
  const annualHoursSaved = hoursPerWeek * people * 52 * (automationPct / 100);
  const annualSavings = annualHoursSaved * hourlyCost;
  const firstYearCost = setupCost + monthlyCost * 12;
  const firstYearNet = annualSavings - firstYearCost;
  // ROI is undefined when there is nothing invested.
  const firstYearRoiPct = firstYearCost > 0 ? (firstYearNet / firstYearCost) * 100 : null;
  const monthlyNetSavings = annualSavings / 12 - monthlyCost;
  let paybackMonths = null; // null = no payback at these numbers
  if (monthlyNetSavings > 0) {
    paybackMonths = setupCost / monthlyNetSavings;
  }

  // Cumulative savings vs. cumulative cost at the end of years 1-3.
  const threeYear = [1, 2, 3].map((year) => ({
    year: `Year ${year}`,
    savings: annualSavings * year,
    cost: setupCost + monthlyCost * 12 * year,
  }));
  const threeYearNet = threeYear[2].savings - threeYear[2].cost;

  return {
    annualHoursSaved,
    annualSavings,
    firstYearCost,
    firstYearNet,
    firstYearRoiPct,
    monthlyNetSavings,
    paybackMonths,
    threeYear,
    threeYearNet,
  };
}

/* ------------------------------------------------------------------ */
/* Compound interest                                                    */
/* ------------------------------------------------------------------ */

export const CONTRIBUTION_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  biweekly: { label: 'Biweekly', perYear: 26 },
  monthly: { label: 'Monthly', perYear: 12 },
  quarterly: { label: 'Quarterly', perYear: 4 },
  annually: { label: 'Annually', perYear: 1 },
};

export const COMPOUNDING_FREQUENCIES = {
  daily: { label: 'Daily (365)', perYear: 365 },
  monthly: { label: 'Monthly (12)', perYear: 12 },
  quarterly: { label: 'Quarterly (4)', perYear: 4 },
  annually: { label: 'Annually (1)', perYear: 1 },
};

/** Rate per contribution period equivalent to nominal rate r compounded n times a year. */
export function periodicRate(annualRatePct, compoundsPerYear, periodsPerYear) {
  const r = annualRatePct / 100;
  return (1 + r / compoundsPerYear) ** (compoundsPerYear / periodsPerYear) - 1;
}

/**
 * Simulate a savings balance period by period.
 *
 * @param {{initial:number, contribution:number, contributionsPerYear:number,
 *          timing:'beginning'|'end', annualRatePct:number, compoundsPerYear:number,
 *          years:number, annualIncreasePct:number}} input
 */
export function simulateCompoundInterest({
  initial,
  contribution,
  contributionsPerYear,
  timing = 'end',
  annualRatePct,
  compoundsPerYear,
  years,
  annualIncreasePct = 0,
}) {
  const p = contributionsPerYear;
  const rc = periodicRate(annualRatePct, compoundsPerYear, p);
  const growth = annualIncreasePct / 100;

  let balance = initial;
  let totalContributions = initial;
  const rows = [];

  for (let year = 1; year <= years; year += 1) {
    const perPeriod = contribution * (1 + growth) ** (year - 1);
    const startBalance = balance;
    let yearContributions = 0;

    for (let k = 0; k < p; k += 1) {
      if (timing === 'beginning') {
        balance += perPeriod;
        balance *= 1 + rc;
      } else {
        balance *= 1 + rc;
        balance += perPeriod;
      }
      yearContributions += perPeriod;
    }

    totalContributions += yearContributions;
    const yearInterest = balance - startBalance - yearContributions;
    rows.push({
      year,
      contributions: yearContributions,
      interest: yearInterest,
      totalContributions,
      totalInterest: balance - totalContributions,
      balance,
    });
  }

  return {
    finalBalance: balance,
    totalContributions,
    totalInterest: balance - totalContributions,
    periodRate: rc,
    rows,
  };
}

/**
 * Closed-form future value (only valid when the annual increase is 0%).
 * FV = P(1+r/n)^(nt) + PMT × ((1+rc)^(pt) − 1)/rc × (1+rc if beginning)
 */
export function compoundInterestClosedForm({
  initial,
  contribution,
  contributionsPerYear,
  timing = 'end',
  annualRatePct,
  compoundsPerYear,
  years,
}) {
  const r = annualRatePct / 100;
  const n = compoundsPerYear;
  const p = contributionsPerYear;
  const rc = periodicRate(annualRatePct, n, p);
  const principalFv = initial * (1 + r / n) ** (n * years);
  const periods = p * years;
  let annuity = rc === 0 ? contribution * periods : (contribution * ((1 + rc) ** periods - 1)) / rc;
  if (timing === 'beginning') annuity *= 1 + rc;
  return principalFv + annuity;
}

/** Year-by-year rows -> CSV text. */
export function compoundRowsToCsv(rows) {
  const header = ['Year', 'Contributions', 'Interest', 'Total Contributions', 'Total Interest', 'Balance'];
  const fmt = (v) => (Number.isFinite(v) ? v.toFixed(2) : '0.00');
  const lines = rows.map((r) =>
    [r.year, fmt(r.contributions), fmt(r.interest), fmt(r.totalContributions), fmt(r.totalInterest), fmt(r.balance)].join(',')
  );
  return [header.join(','), ...lines].join('\n');
}

/* ------------------------------------------------------------------ */
/* Kelly criterion                                                      */
/* ------------------------------------------------------------------ */

export const KELLY_FRACTIONS = {
  full: { label: 'Full Kelly', multiplier: 1 },
  half: { label: 'Half Kelly', multiplier: 0.5 },
  quarter: { label: 'Quarter Kelly', multiplier: 0.25 },
};

/**
 * Convert odds text to decimal odds.
 * @param {string} raw
 * @param {'american'|'decimal'|'fractional'} format
 * @returns {{decimal:number|null, error:string|null}}
 */
export function oddsToDecimal(raw, format) {
  const text = String(raw ?? '').trim().replace(/\s+/g, '');
  if (text === '') return { decimal: null, error: 'Odds are required.' };

  if (format === 'american') {
    if (!/^[-+]?\d+(\.\d+)?$/.test(text)) return { decimal: null, error: 'American odds look like +150 or -200.' };
    const a = Number(text);
    if (a >= 100) return { decimal: 1 + a / 100, error: null };
    if (a <= -100) return { decimal: 1 + 100 / Math.abs(a), error: null };
    return { decimal: null, error: 'American odds must be +100 or higher, or -100 or lower.' };
  }

  if (format === 'fractional') {
    const m = text.match(/^(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/);
    if (!m) return { decimal: null, error: 'Fractional odds look like 5/2 or 1/4.' };
    const num = Number(m[1]);
    const den = m[2] === undefined ? 1 : Number(m[2]);
    if (!(num > 0) || !(den > 0)) return { decimal: null, error: 'Both parts of fractional odds must be above zero.' };
    return { decimal: 1 + num / den, error: null };
  }

  // decimal
  if (!/^\d+(\.\d+)?$/.test(text)) return { decimal: null, error: 'Decimal odds look like 2.50.' };
  const d = Number(text);
  if (!(d > 1)) return { decimal: null, error: 'Decimal odds must be greater than 1.00.' };
  return { decimal: d, error: null };
}

/**
 * Kelly for a single bet with net odds b (decimal − 1).
 * f* = (b·p − q) / b
 */
export function kellyFromOdds({ decimalOdds, winProbPct, bankroll, fraction = 1 }) {
  const p = winProbPct / 100;
  const q = 1 - p;
  const b = decimalOdds - 1;
  const fullKelly = b > 0 ? (b * p - q) / b : -1;
  const impliedProbPct = (1 / decimalOdds) * 100;
  const edgePct = (b * p - q) * 100; // expected profit per $1 staked
  return buildKellyResult({ fullKelly, fraction, bankroll, impliedProbPct, edgePct });
}

/**
 * Kelly for an investment with average gain b and average loss a (both as % of the amount risked).
 * f* = p/a − q/b
 */
export function kellyForInvesting({ winProbPct, avgGainPct, avgLossPct, bankroll, fraction = 1 }) {
  const p = winProbPct / 100;
  const q = 1 - p;
  const b = avgGainPct / 100;
  const a = avgLossPct / 100;
  const fullKelly = a > 0 && b > 0 ? p / a - q / b : -1;
  // Break-even win probability where expected value is zero: p·b = q·a -> p = a/(a+b)
  const impliedProbPct = a + b > 0 ? (a / (a + b)) * 100 : 0;
  const edgePct = (p * b - q * a) * 100; // expected return per $1 at risk
  return buildKellyResult({ fullKelly, fraction, bankroll, impliedProbPct, edgePct });
}

function buildKellyResult({ fullKelly, fraction, bankroll, impliedProbPct, edgePct }) {
  const hasEdge = fullKelly > 0;
  const fullKellyPct = hasEdge ? fullKelly * 100 : 0;
  const selectedPct = fullKellyPct * fraction;
  // Never suggest staking more than the whole bankroll (that would imply leverage).
  const cappedPct = Math.min(selectedPct, 100);
  return {
    hasEdge,
    rawFullKelly: fullKelly,
    fullKellyPct,
    selectedPct,
    cappedAtBankroll: selectedPct > 100,
    amount: hasEdge ? (bankroll * cappedPct) / 100 : 0,
    impliedProbPct,
    edgePct,
    aggressive: fullKellyPct > 25,
  };
}

/** Format decimal odds in another odds format (used when the user switches formats). */
export function decimalToOddsString(decimal, format) {
  if (!(decimal > 1) || !Number.isFinite(decimal)) return '';
  const b = decimal - 1;
  if (format === 'american') {
    return b >= 1 ? `+${Math.round(b * 100)}` : `-${Math.round(100 / b)}`;
  }
  if (format === 'fractional') {
    // Closest fraction with a denominator up to 100.
    let best = { num: Math.round(b), den: 1, err: Math.abs(b - Math.round(b)) };
    for (let den = 1; den <= 100 && best.err > 1e-9; den += 1) {
      const num = Math.round(b * den);
      const err = Math.abs(b - num / den);
      if (num > 0 && err < best.err - 1e-12) best = { num, den, err };
    }
    return `${best.num}/${best.den}`;
  }
  return decimal.toFixed(2);
}
