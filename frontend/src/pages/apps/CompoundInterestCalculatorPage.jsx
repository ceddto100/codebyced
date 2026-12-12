import React, { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import AppPageLayout from '../../components/apps/AppPageLayout';
import {
  useFormState,
  NumberField,
  SelectField,
  SegmentedField,
  ResetButton,
  Stat,
  FixInputsNotice,
} from '../../components/apps/FormControls';
import { CHART, tooltipStyle } from '../../components/apps/chartTheme';
import {
  simulateCompoundInterest,
  compoundRowsToCsv,
  CONTRIBUTION_FREQUENCIES,
  COMPOUNDING_FREQUENCIES,
} from '../../lib/calculators';
import { formatCurrency, formatCurrencyCompact, parseNumberInput } from '../../lib/format';

const DEFAULTS = {
  initial: '1000',
  contribution: '100',
  frequency: 'monthly',
  timing: 'end',
  rate: '7',
  compounding: 'monthly',
  years: '20',
  increase: '0',
};

const RULES = {
  initial: { label: 'Initial deposit', min: 0, max: 1000000000 },
  contribution: { label: 'Contribution', min: 0, max: 100000000 },
  rate: { label: 'Annual interest rate', min: 0, max: 100 },
  years: { label: 'Years', min: 1, max: 100, integer: true },
  increase: { label: 'Annual contribution increase', min: 0, max: 100 },
};

const toOptions = (obj) => Object.entries(obj).map(([value, { label }]) => ({ value, label }));

const FAQS = [
  {
    q: 'What is the difference between compounding frequency and contribution frequency?',
    a: 'Compounding frequency is how often interest is added to your balance (for example, daily for many savings accounts or monthly for some CDs). Contribution frequency is how often you deposit money. They are independent: you might deposit every two weeks into an account that compounds daily. The calculator converts the interest rate to match your deposit schedule so both are handled correctly.',
  },
  {
    q: 'Should I choose beginning or end of period for contributions?',
    a: 'Choose "End" if you deposit after each period has passed, which is typical for automatic transfers on payday. Choose "Beginning" if the money goes in at the start of each period. Beginning-of-period deposits earn one extra period of interest each time, so the final balance is slightly higher.',
  },
  {
    q: 'What interest rate should I use?',
    a: 'For a savings account or CD, use the advertised APY or rate. For investments, many people use a long-run average, but returns vary a lot from year to year and are not guaranteed. Running the calculator at a few different rates, such as 4%, 6% and 8%, gives you a range instead of a single prediction.',
  },
  {
    q: 'Does this include taxes, fees or inflation?',
    a: 'No. The results are before taxes, account fees and inflation. To get a rough inflation-adjusted figure, subtract your expected inflation rate from the interest rate, for example 7% minus 3% gives a 4% real rate.',
  },
  {
    q: 'Is my information stored?',
    a: 'No. All calculations happen in your browser and nothing is saved or sent anywhere. The CSV download is generated on your device.',
  },
];

const CompoundInterestCalculatorPage = () => {
  const [values, setField, reset] = useFormState(DEFAULTS);
  const [showTable, setShowTable] = useState(false);

  const parsed = useMemo(() => {
    const out = {};
    const errors = {};
    Object.keys(RULES).forEach((k) => {
      const { value, error } = parseNumberInput(values[k], RULES[k]);
      out[k] = value;
      if (error) errors[k] = error;
    });
    return { values: out, errors, valid: Object.keys(errors).length === 0 };
  }, [values]);

  const result = useMemo(() => {
    if (!parsed.valid) return null;
    const v = parsed.values;
    return simulateCompoundInterest({
      initial: v.initial,
      contribution: v.contribution,
      contributionsPerYear: CONTRIBUTION_FREQUENCIES[values.frequency].perYear,
      timing: values.timing,
      annualRatePct: v.rate,
      compoundsPerYear: COMPOUNDING_FREQUENCIES[values.compounding].perYear,
      years: v.years,
      annualIncreasePct: v.increase,
    });
  }, [parsed, values.frequency, values.timing, values.compounding]);

  const chartData = useMemo(
    () =>
      result
        ? [
            { year: 0, contributions: parsed.values.initial, interest: 0 },
            ...result.rows.map((r) => ({ year: r.year, contributions: r.totalContributions, interest: r.totalInterest })),
          ]
        : [],
    [result, parsed.values.initial]
  );

  const downloadCsv = () => {
    if (!result) return;
    const blob = new Blob([compoundRowsToCsv(result.rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compound-interest-schedule.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const num = (name, props) => (
    <NumberField
      id={`ci-${name}`}
      value={values[name]}
      onChange={(v) => setField(name, v)}
      error={parsed.errors[name]}
      {...props}
    />
  );

  const tool = (
    <section aria-label="Compound interest calculator" className="grid lg:grid-cols-5 gap-6">
      <form
        className="lg:col-span-2 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6 space-y-5"
        onSubmit={(e) => e.preventDefault()}
        noValidate
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-100">Your savings plan</h2>
          <ResetButton onClick={reset} />
        </div>
        {num('initial', { label: 'Initial deposit', prefix: '$', placeholder: 'e.g. 1000' })}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {num('contribution', { label: 'Contribution amount', prefix: '$', placeholder: 'e.g. 100' })}
          <SelectField
            id="ci-frequency"
            label="Contribution frequency"
            value={values.frequency}
            onChange={(v) => setField('frequency', v)}
            options={toOptions(CONTRIBUTION_FREQUENCIES)}
          />
        </div>
        <SegmentedField
          name="ci-timing"
          legend="Contribution timing"
          value={values.timing}
          onChange={(v) => setField('timing', v)}
          options={[
            { value: 'beginning', label: 'Beginning of period' },
            { value: 'end', label: 'End of period' },
          ]}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {num('rate', { label: 'Annual interest rate', suffix: '%', placeholder: 'e.g. 7' })}
          <SelectField
            id="ci-compounding"
            label="Compounding"
            value={values.compounding}
            onChange={(v) => setField('compounding', v)}
            options={toOptions(COMPOUNDING_FREQUENCIES)}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {num('years', { label: 'Years to grow', placeholder: 'e.g. 20', inputMode: 'numeric' })}
          {num('increase', { label: 'Yearly contribution increase', suffix: '%', placeholder: 'e.g. 3', hint: 'Raise deposits each year.' })}
        </div>
      </form>

      <div className="lg:col-span-3 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Results</h2>
        <div aria-live="polite" aria-atomic="true">
          {!result ? (
            <FixInputsNotice />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Stat label="Final balance" value={formatCurrency(result.finalBalance)} highlight />
              <Stat
                label="Total contributions"
                value={formatCurrency(result.totalContributions)}
                sub={`Includes ${formatCurrency(parsed.values.initial)} initial deposit`}
              />
              <Stat label="Total interest" value={formatCurrency(result.totalInterest)} />
            </div>
          )}
        </div>

        {result && (
          <>
            <figure className="mt-6">
              <figcaption className="text-sm font-medium text-gray-200 mb-2">Balance by year: contributions vs. interest</figcaption>
              <div className="h-64" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={CHART.grid} vertical={false} />
                    <XAxis dataKey="year" stroke={CHART.axis} tickLine={false} axisLine={{ stroke: CHART.grid }} />
                    <YAxis stroke={CHART.axis} tickLine={false} axisLine={false} tickFormatter={formatCurrencyCompact} width={64} />
                    <Tooltip
                      formatter={(v) => formatCurrency(v)}
                      labelFormatter={(y) => `Year ${y}`}
                      {...tooltipStyle}
                      cursor={{ stroke: '#6b7280', strokeWidth: 1 }}
                    />
                    <Legend wrapperStyle={{ color: '#e5e7eb', fontSize: 13 }} />
                    <Area isAnimationActive={false} type="monotone" dataKey="contributions" name="Contributions" stackId="1" stroke={CHART.seriesB} strokeWidth={2} fill={CHART.seriesB} fillOpacity={0.55} />
                    <Area isAnimationActive={false} type="monotone" dataKey="interest" name="Interest" stackId="1" stroke={CHART.seriesA} strokeWidth={2} fill={CHART.seriesA} fillOpacity={0.55} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </figure>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowTable((s) => !s)}
                aria-expanded={showTable}
                aria-controls="ci-table"
                className="bg-gray-800 hover:bg-gray-700 text-gray-100 px-4 py-2 rounded-lg border border-gray-700 text-sm transition-all"
              >
                {showTable ? 'Hide' : 'Show'} year-by-year table
              </button>
              <button
                type="button"
                onClick={downloadCsv}
                className="bg-blue-700 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm transition-all hover:shadow-lg hover:shadow-cyan-900/30"
              >
                Download CSV
              </button>
            </div>

            <div id="ci-table" className={`${showTable ? 'block' : 'sr-only'} mt-4 max-h-96 overflow-auto rounded-xl border border-gray-800`}>
              <table className="w-full text-sm text-right">
                <caption className="sr-only">Year-by-year balance, contributions and interest</caption>
                <thead className="sticky top-0 bg-gray-900 text-gray-300">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left">Year</th>
                    <th scope="col" className="px-3 py-2">Contributions</th>
                    <th scope="col" className="px-3 py-2">Interest</th>
                    <th scope="col" className="px-3 py-2 hidden sm:table-cell">Total interest</th>
                    <th scope="col" className="px-3 py-2">Balance</th>
                  </tr>
                </thead>
                <tbody className="text-gray-200">
                  {result.rows.map((r) => (
                    <tr key={r.year} className="border-t border-gray-800">
                      <th scope="row" className="px-3 py-2 text-left font-medium">{r.year}</th>
                      <td className="px-3 py-2">{formatCurrency(r.contributions)}</td>
                      <td className="px-3 py-2">{formatCurrency(r.interest)}</td>
                      <td className="px-3 py-2 hidden sm:table-cell">{formatCurrency(r.totalInterest)}</td>
                      <td className="px-3 py-2 font-semibold">{formatCurrency(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );

  return (
    <AppPageLayout
      slug="compound-interest-calculator"
      metaTitle="Compound Interest Calculator with Contributions | CodeByCed"
      metaDescription="Free compound interest calculator with weekly to annual contributions, daily to annual compounding, yearly increases, a growth chart, a year-by-year table and CSV export."
      heading="Compound Interest Calculator"
      intro="See how an initial deposit and regular contributions can grow over time with compound interest, year by year."
      tool={tool}
      faqs={FAQS}
      disclaimer
    >
      <h2>How to use this tool</h2>
      <p>
        Start with what you have today in <strong>Initial deposit</strong>, then enter how much you plan to add and how
        often in <strong>Contribution amount</strong> and <strong>Contribution frequency</strong>. Choose whether those
        deposits happen at the beginning or the end of each period. Next, enter the <strong>annual interest
        rate</strong>, pick how often the account <strong>compounds</strong>, and set the number of <strong>years</strong>.
        If you expect to save more as your income grows, use <strong>Yearly contribution increase</strong> to raise your
        deposits by a fixed percentage every year.
      </p>
      <p>
        Results update instantly. The three summary figures show where you end up; the stacked chart shows how much of
        the balance came from your own money versus interest; and the year-by-year table, which you can download as a
        CSV for Excel or Google Sheets, shows the exact path. Reset returns everything to the example values.
      </p>

      <h2>How it works</h2>
      <p>
        Compound interest means you earn interest on your interest. The calculator simulates your account one
        contribution period at a time. First it converts the nominal annual rate <code>r</code>, compounded{' '}
        <code>n</code> times a year, into an equivalent rate for each of the <code>p</code> contribution periods in a
        year:
      </p>
      <p><code>rc = (1 + r/n)^(n/p) − 1</code></p>
      <p>
        Each period, the balance grows by <code>rc</code> and the contribution is added, either before the growth
        (beginning of period) or after it (end of period). At the start of each new year the contribution is increased
        by your yearly increase percentage. With a 0% rate, <code>rc</code> is simply zero and the balance is the sum of
        your deposits, with no division anywhere.
      </p>
      <p>When the yearly increase is 0%, the simulation matches the standard closed-form formula exactly:</p>
      <p><code>FV = P(1 + r/n)^(n·t) + PMT × ((1 + rc)^(p·t) − 1) ÷ rc × (1 + rc if contributions are at the beginning)</code></p>
      <p>
        Here <code>P</code> is the initial deposit, <code>PMT</code> the contribution and <code>t</code> the number of
        years. The first term is the growth of your starting balance, and the second is the future value of your series
        of deposits.
      </p>

      <h2>Worked example with the default numbers</h2>
      <p>
        Suppose you deposit $1,000 today, add $100 at the end of every month, earn 7% a year compounded monthly, and
        leave it alone for 20 years. Because contributions and compounding are both monthly, <code>rc</code> = 0.07 ÷ 12
        ≈ 0.5833% per month.
      </p>
      <ul>
        <li>The initial $1,000 grows to $1,000 × (1.005833)^240 ≈ <strong>$4,038.74</strong>.</li>
        <li>The 240 monthly deposits of $100 grow to $100 × ((1.005833)^240 − 1) ÷ 0.005833 ≈ <strong>$52,092.67</strong>.</li>
        <li>Final balance ≈ <strong>$56,131.40</strong>.</li>
        <li>You put in $1,000 + 240 × $100 = <strong>$25,000</strong>, so about <strong>$31,131</strong> is interest.</li>
      </ul>
      <p>
        Notice that interest ends up larger than everything you deposited. On the chart, the interest layer is thin for
        the first few years and then widens sharply. That curve is the reason starting early matters more than starting
        big: the last few years of growth do most of the work.
      </p>

      <h2>Tips for using the results</h2>
      <p>
        Treat the output as a planning estimate, not a promise. Savings account rates change, and investment returns
        swing up and down. Try a cautious, a middle and an optimistic rate to see a realistic range. Small changes to
        the contribution or the number of years usually move the final number more than chasing a slightly higher rate.
      </p>
    </AppPageLayout>
  );
};

export default CompoundInterestCalculatorPage;
