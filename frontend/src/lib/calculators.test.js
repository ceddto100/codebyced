import {
  calculateAutomationRoi,
  simulateCompoundInterest,
  compoundInterestClosedForm,
  compoundRowsToCsv,
  periodicRate,
  oddsToDecimal,
  decimalToOddsString,
  kellyFromOdds,
  kellyForInvesting,
  CONTRIBUTION_FREQUENCIES,
  COMPOUNDING_FREQUENCIES,
} from './calculators';
import { formatCurrency, formatPercent, parseNumberInput } from './format';

describe('calculateAutomationRoi', () => {
  const defaults = {
    hoursPerWeek: 10,
    people: 1,
    hourlyCost: 25,
    automationPct: 80,
    setupCost: 1500,
    monthlyCost: 50,
  };

  test('default values', () => {
    const r = calculateAutomationRoi(defaults);
    expect(r.annualHoursSaved).toBeCloseTo(416);
    expect(r.annualSavings).toBeCloseTo(10400);
    expect(r.firstYearCost).toBeCloseTo(2100);
    expect(r.firstYearNet).toBeCloseTo(8300);
    expect(r.firstYearRoiPct).toBeCloseTo(395.238, 2);
    expect(r.monthlyNetSavings).toBeCloseTo(816.667, 2);
    expect(r.paybackMonths).toBeCloseTo(1.8367, 3);
    expect(r.threeYear[2]).toEqual({ year: 'Year 3', savings: 31200, cost: 3300 });
  });

  test('no payback when monthly savings do not cover the monthly cost', () => {
    const r = calculateAutomationRoi({ ...defaults, hoursPerWeek: 0.1, monthlyCost: 500 });
    expect(r.monthlyNetSavings).toBeLessThanOrEqual(0);
    expect(r.paybackMonths).toBeNull();
  });

  test('zero cost has no ROI percentage (no division by zero)', () => {
    const r = calculateAutomationRoi({ ...defaults, setupCost: 0, monthlyCost: 0 });
    expect(r.firstYearRoiPct).toBeNull();
    expect(r.paybackMonths).toBe(0);
  });
});

describe('compound interest', () => {
  const base = {
    initial: 1000,
    contribution: 100,
    contributionsPerYear: 12,
    timing: 'end',
    annualRatePct: 7,
    compoundsPerYear: 12,
    years: 20,
    annualIncreasePct: 0,
  };

  test('spot check: $1000 + $100/mo at 7% monthly for 20 years ≈ $56,000', () => {
    const r = simulateCompoundInterest(base);
    expect(r.finalBalance).toBeGreaterThan(55500);
    expect(r.finalBalance).toBeLessThan(56500);
    expect(r.finalBalance).toBeCloseTo(56131.39, 0);
    expect(r.totalContributions).toBeCloseTo(25000);
    expect(r.totalInterest).toBeCloseTo(r.finalBalance - 25000);
    expect(r.rows).toHaveLength(20);
  });

  test('matches the closed form for every frequency/compounding/timing combo at 0% increase', () => {
    Object.values(CONTRIBUTION_FREQUENCIES).forEach(({ perYear }) => {
      Object.values(COMPOUNDING_FREQUENCIES).forEach(({ perYear: n }) => {
        ['beginning', 'end'].forEach((timing) => {
          const input = { ...base, contributionsPerYear: perYear, compoundsPerYear: n, timing, years: 15, annualRatePct: 6.5 };
          const sim = simulateCompoundInterest(input).finalBalance;
          const closed = compoundInterestClosedForm(input);
          expect(Math.abs(sim - closed) / closed).toBeLessThan(1e-9);
        });
      });
    });
  });

  test('0% rate has no division by zero', () => {
    const r = simulateCompoundInterest({ ...base, annualRatePct: 0 });
    expect(r.finalBalance).toBeCloseTo(25000);
    expect(r.totalInterest).toBeCloseTo(0);
    expect(compoundInterestClosedForm({ ...base, annualRatePct: 0 })).toBeCloseTo(25000);
    expect(periodicRate(0, 12, 12)).toBe(0);
  });

  test('beginning timing earns more than end timing', () => {
    const end = simulateCompoundInterest(base).finalBalance;
    const begin = simulateCompoundInterest({ ...base, timing: 'beginning' }).finalBalance;
    expect(begin).toBeGreaterThan(end);
  });

  test('annual increase steps contributions up each year', () => {
    const r = simulateCompoundInterest({ ...base, annualIncreasePct: 10, years: 3 });
    expect(r.rows[0].contributions).toBeCloseTo(1200);
    expect(r.rows[1].contributions).toBeCloseTo(1320);
    expect(r.rows[2].contributions).toBeCloseTo(1452);
  });

  test('CSV export', () => {
    const csv = compoundRowsToCsv(simulateCompoundInterest({ ...base, years: 2 }).rows);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Year,Contributions,Interest,Total Contributions,Total Interest,Balance');
    expect(lines).toHaveLength(3);
    expect(lines[1].startsWith('1,1200.00,')).toBe(true);
  });
});

describe('Kelly criterion', () => {
  test('odds conversion', () => {
    expect(oddsToDecimal('+150', 'american').decimal).toBeCloseTo(2.5);
    expect(oddsToDecimal('-200', 'american').decimal).toBeCloseTo(1.5);
    expect(oddsToDecimal('50', 'american').error).toBeTruthy();
    expect(oddsToDecimal('5/2', 'fractional').decimal).toBeCloseTo(3.5);
    expect(oddsToDecimal('1/4', 'fractional').decimal).toBeCloseTo(1.25);
    expect(oddsToDecimal('0/4', 'fractional').error).toBeTruthy();
    expect(oddsToDecimal('2.0', 'decimal').decimal).toBe(2);
    expect(oddsToDecimal('1', 'decimal').error).toBeTruthy();
    expect(oddsToDecimal('abc', 'decimal').error).toBeTruthy();
  });

  test('decimal odds back to other formats', () => {
    expect(decimalToOddsString(2.5, 'american')).toBe('+150');
    expect(decimalToOddsString(1.5, 'american')).toBe('-200');
    expect(decimalToOddsString(3.5, 'fractional')).toBe('5/2');
    expect(decimalToOddsString(1.25, 'fractional')).toBe('1/4');
    expect(decimalToOddsString(2, 'decimal')).toBe('2.00');
    expect(decimalToOddsString(NaN, 'decimal')).toBe('');
  });

  test('spot check: decimal 2.0 with p = 55% -> full Kelly 10%', () => {
    const r = kellyFromOdds({ decimalOdds: 2, winProbPct: 55, bankroll: 1000, fraction: 0.5 });
    expect(r.fullKellyPct).toBeCloseTo(10);
    expect(r.selectedPct).toBeCloseTo(5);
    expect(r.amount).toBeCloseTo(50);
    expect(r.impliedProbPct).toBeCloseTo(50);
    expect(r.edgePct).toBeCloseTo(10);
    expect(r.hasEdge).toBe(true);
  });

  test('no edge -> $0', () => {
    const r = kellyFromOdds({ decimalOdds: 1.8, winProbPct: 50, bankroll: 1000, fraction: 1 });
    expect(r.hasEdge).toBe(false);
    expect(r.amount).toBe(0);
    expect(r.fullKellyPct).toBe(0);
  });

  test('aggressive warning above 25%', () => {
    expect(kellyFromOdds({ decimalOdds: 3, winProbPct: 60, bankroll: 100 }).aggressive).toBe(true);
  });

  test('investing mode: f* = p/a − q/b', () => {
    // p = 0.6, a = 0.2, b = 0.3 -> 3 − 1.333 = 1.6667 (capped at bankroll)
    const r = kellyForInvesting({ winProbPct: 60, avgGainPct: 30, avgLossPct: 20, bankroll: 1000, fraction: 0.25 });
    expect(r.fullKellyPct).toBeCloseTo(166.667, 2);
    expect(r.selectedPct).toBeCloseTo(41.667, 2);
    expect(r.amount).toBeCloseTo(416.67, 1);
    expect(r.impliedProbPct).toBeCloseTo(40);
    expect(r.edgePct).toBeCloseTo(10);

    const full = kellyForInvesting({ winProbPct: 60, avgGainPct: 30, avgLossPct: 20, bankroll: 1000, fraction: 1 });
    expect(full.cappedAtBankroll).toBe(true);
    expect(full.amount).toBe(1000);

    const none = kellyForInvesting({ winProbPct: 40, avgGainPct: 10, avgLossPct: 10, bankroll: 1000 });
    expect(none.hasEdge).toBe(false);
    expect(none.amount).toBe(0);
  });
});

describe('formatting & parsing', () => {
  test('currency and percent', () => {
    expect(formatCurrency(1234567.891)).toBe('$1,234,567.89');
    expect(formatCurrency(NaN)).toBe('$0.00');
    expect(formatCurrency(Infinity)).toBe('$0.00');
    expect(formatCurrency(-0.001)).toBe('$0.00');
    expect(formatPercent(12.3456)).toBe('12.35%');
    expect(formatPercent(NaN)).toBe('0.00%');
  });

  test('parseNumberInput', () => {
    expect(parseNumberInput('1,500', { min: 0 })).toEqual({ value: 1500, error: null });
    expect(parseNumberInput('$25', { min: 0 }).value).toBe(25);
    expect(parseNumberInput('', { label: 'Hours' }).error).toBe('Hours is required.');
    expect(parseNumberInput('abc').error).toMatch(/number/);
    expect(parseNumberInput('-1', { min: 0 }).error).toMatch(/at least 0/);
    expect(parseNumberInput('2.5', { integer: true }).error).toMatch(/whole/);
    expect(parseNumberInput('1e400').error).toMatch(/number/);
  });
});
