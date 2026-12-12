import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import AppPageLayout from '../../components/apps/AppPageLayout';
import {
  useFormState,
  NumberField,
  RangeField,
  ResetButton,
  Stat,
  FixInputsNotice,
} from '../../components/apps/FormControls';
import { CHART, tooltipStyle } from '../../components/apps/chartTheme';
import { calculateAutomationRoi } from '../../lib/calculators';
import { formatCurrency, formatCurrencyCompact, formatNumber, formatPercent, parseNumberInput } from '../../lib/format';

const DEFAULTS = {
  hoursPerWeek: '10',
  people: '1',
  hourlyCost: '25',
  automationPct: '80',
  setupCost: '1500',
  monthlyCost: '50',
};

const RULES = {
  hoursPerWeek: { label: 'Hours per week', min: 0, max: 168 },
  people: { label: 'Number of people', min: 1, max: 100000, integer: true },
  hourlyCost: { label: 'Hourly cost', min: 0, max: 100000 },
  automationPct: { label: 'Automation share', min: 0, max: 100 },
  setupCost: { label: 'Setup cost', min: 0, max: 100000000 },
  monthlyCost: { label: 'Monthly cost', min: 0, max: 10000000 },
};

const FAQS = [
  {
    q: 'What counts as the "hourly cost" of a person?',
    a: 'Use the fully loaded cost, not just the wage. A common rule of thumb is wage plus 25 to 40 percent to cover payroll taxes, benefits, software seats and overhead. If you are a solo owner, use the hourly rate you could bill a client for that time.',
  },
  {
    q: 'How do I estimate what percentage automation can handle?',
    a: 'List the steps of the task and mark the ones that follow clear rules, such as copying data between apps, sending templated emails or generating reports. Those are usually automatable. Steps that need judgment, negotiation or exception handling usually are not. Most real workflows land between 50 and 90 percent.',
  },
  {
    q: 'Why does the calculator say there is no payback?',
    a: 'Payback only happens when the monthly value of the hours saved is larger than the monthly cost of running the automation. If the time saved is small or the subscription is expensive, the setup cost is never recovered. Try fewer paid tools, a cheaper platform, or automating a bigger task.',
  },
  {
    q: 'Does saving hours mean saving money?',
    a: 'Only if the freed time is used for something valuable, such as serving more customers, selling, or avoiding overtime and new hires. The dollar figure here is the value of the time, which is the standard way to compare automation projects, but your real cash savings depend on how that time is redeployed.',
  },
  {
    q: 'Is my data saved or sent anywhere?',
    a: 'No. The calculator runs entirely in your browser. Nothing you type is stored, logged or sent to a server, and refreshing the page clears it.',
  },
];

const RoiCalculatorPage = () => {
  const [values, setField, reset] = useFormState(DEFAULTS);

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

  const result = useMemo(() => (parsed.valid ? calculateAutomationRoi(parsed.values) : null), [parsed]);

  const field = (name, props) => (
    <NumberField
      id={`roi-${name}`}
      value={values[name]}
      onChange={(v) => setField(name, v)}
      error={parsed.errors[name]}
      {...props}
    />
  );

  const tool = (
    <section aria-label="Automation ROI calculator" className="grid lg:grid-cols-5 gap-6">
      <form
        className="lg:col-span-2 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6 space-y-5"
        onSubmit={(e) => e.preventDefault()}
        noValidate
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-100">Your numbers</h2>
          <ResetButton onClick={reset} />
        </div>
        {field('hoursPerWeek', { label: 'Hours per week spent on the task (per person)', placeholder: 'e.g. 10', suffix: 'hrs' })}
        {field('people', { label: 'Number of people doing it', placeholder: 'e.g. 1', inputMode: 'numeric' })}
        {field('hourlyCost', { label: 'Hourly cost per person', placeholder: 'e.g. 25', prefix: '$', hint: 'Wage plus taxes, benefits and overhead.' })}
        <RangeField
          id="roi-automationPct"
          label="Share of the task automation can handle"
          value={values.automationPct}
          onChange={(v) => setField('automationPct', v)}
          min={0}
          max={100}
          step={5}
          format={(v) => `${v}%`}
        />
        {field('setupCost', { label: 'One-time setup cost', placeholder: 'e.g. 1500', prefix: '$' })}
        {field('monthlyCost', { label: 'Monthly automation cost', placeholder: 'e.g. 50', prefix: '$', hint: 'Software subscriptions, API usage and maintenance.' })}
      </form>

      <div className="lg:col-span-3 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Results</h2>
        <div aria-live="polite" aria-atomic="true">
          {!result ? (
            <FixInputsNotice />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Stat label="Annual savings" value={formatCurrency(result.annualSavings)} highlight />
              <Stat
                label="Payback period"
                value={
                  result.paybackMonths === null
                    ? 'No payback at these numbers'
                    : `${formatNumber(result.paybackMonths, 1)} months`
                }
                highlight
              />
              <Stat label="Hours saved per year" value={`${formatNumber(result.annualHoursSaved, 1)} hrs`} />
              <Stat
                label="First-year net"
                value={formatCurrency(result.firstYearNet)}
                sub={`After ${formatCurrency(result.firstYearCost)} in first-year costs`}
              />
              <Stat
                label="First-year ROI"
                value={result.firstYearRoiPct === null ? 'N/A (no cost entered)' : formatPercent(result.firstYearRoiPct)}
              />
              <Stat label="Net after 3 years" value={formatCurrency(result.threeYearNet)} />
            </div>
          )}
        </div>

        {result && (
          <figure className="mt-6">
            <figcaption className="text-sm font-medium text-gray-200 mb-2">Cumulative savings vs. cost over 3 years</figcaption>
            <div className="h-64" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.threeYear} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="year" stroke={CHART.axis} tickLine={false} axisLine={{ stroke: CHART.grid }} />
                  <YAxis stroke={CHART.axis} tickLine={false} axisLine={false} tickFormatter={formatCurrencyCompact} width={64} />
                  <Tooltip formatter={(v) => formatCurrency(v)} {...tooltipStyle} />
                  <Legend wrapperStyle={{ color: '#e5e7eb', fontSize: 13 }} />
                  <Bar isAnimationActive={false} dataKey="savings" name="Savings" fill={CHART.seriesA} radius={[4, 4, 0, 0]} maxBarSize={48} />
                  <Bar isAnimationActive={false} dataKey="cost" name="Cost" fill={CHART.seriesB} radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <table className="sr-only">
              <caption>Cumulative savings and cost by year</caption>
              <thead>
                <tr><th scope="col">Year</th><th scope="col">Savings</th><th scope="col">Cost</th></tr>
              </thead>
              <tbody>
                {result.threeYear.map((r) => (
                  <tr key={r.year}><th scope="row">{r.year}</th><td>{formatCurrency(r.savings)}</td><td>{formatCurrency(r.cost)}</td></tr>
                ))}
              </tbody>
            </table>
          </figure>
        )}
      </div>

      <aside className="lg:col-span-5 rounded-xl border border-cyan-400/20 bg-gradient-to-r from-blue-900/50 to-cyan-900/30 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Want this automated for your business?</h2>
          <p className="text-gray-300 mt-1">I build custom workflows with Make.com, Zapier, n8n and Python that pay for themselves.</p>
        </div>
        <Link
          to="/services/workflow-automation"
          className="shrink-0 inline-flex items-center justify-center bg-blue-700 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg transition-all duration-300 hover:shadow-lg hover:shadow-cyan-900/30"
        >
          See automation services →
        </Link>
      </aside>
    </section>
  );

  return (
    <AppPageLayout
      slug="roi-calculator"
      metaTitle="Automation ROI Calculator: Hours & Money Saved | CodeByCed"
      metaDescription="Free automation ROI calculator. Estimate hours saved, annual savings, first-year ROI and payback period for automating a repetitive business task."
      heading="Automation ROI Calculator"
      intro="Estimate how many hours and dollars you could save each year by automating a repetitive task, and how fast the automation pays for itself."
      tool={tool}
      faqs={FAQS}
      disclaimer
    >
      <h2>How to use this tool</h2>
      <p>
        Pick one repetitive task in your business: entering orders into a spreadsheet, chasing invoices, copying leads
        from a form into your CRM, building the same weekly report. Then fill in the six fields on the left. Results
        update as you type, so you can play with the numbers and see which ones matter most.
      </p>
      <ol>
        <li><strong>Hours per week</strong> is how long one person spends on the task in a typical week.</li>
        <li><strong>Number of people</strong> is how many people do that same task. Ten minutes a day across a team of eight adds up fast.</li>
        <li><strong>Hourly cost</strong> is what an hour of that person's time costs the business, including taxes and benefits.</li>
        <li><strong>Share automation can handle</strong> is the percentage of the work a workflow could take over. Be honest here: 100% is rare.</li>
        <li><strong>Setup cost</strong> is the one-time price to design, build and test the automation, whether you pay a developer or spend your own time.</li>
        <li><strong>Monthly cost</strong> covers software subscriptions, API usage and upkeep.</li>
      </ol>
      <p>
        If any field is blank or out of range, it is outlined in red with a short note, and the results wait until it is
        fixed. Use the Reset button to go back to the example numbers.
      </p>

      <h2>How it works</h2>
      <p>The calculator uses straightforward arithmetic so you can check every number by hand:</p>
      <ul>
        <li><code>Annual hours saved = hours per week × people × 52 × (automation % ÷ 100)</code></li>
        <li><code>Annual savings = annual hours saved × hourly cost</code></li>
        <li><code>First-year cost = setup cost + monthly cost × 12</code></li>
        <li><code>First-year net = annual savings − first-year cost</code></li>
        <li><code>First-year ROI % = first-year net ÷ first-year cost × 100</code></li>
        <li><code>Monthly net savings = annual savings ÷ 12 − monthly cost</code></li>
        <li><code>Payback months = setup cost ÷ monthly net savings</code></li>
      </ul>
      <p>
        If the monthly net savings are zero or negative, the automation never earns back its setup cost, and the tool
        says so instead of showing a meaningless number. The chart stacks up the running totals for three years: the
        savings bar grows by the same amount each year, while the cost bar starts with the setup fee and then only adds
        the monthly running cost. The gap between the two bars is your cumulative profit.
      </p>

      <h2>Worked example with the default numbers</h2>
      <p>
        Say one person spends 10 hours a week on a task, their time costs $25 an hour, an automation can handle 80% of
        it, setup costs $1,500 and the tools run $50 a month.
      </p>
      <ul>
        <li>Hours saved: 10 × 1 × 52 × 0.80 = <strong>416 hours a year</strong>, or about ten full work weeks.</li>
        <li>Annual savings: 416 × $25 = <strong>$10,400</strong>.</li>
        <li>First-year cost: $1,500 + $50 × 12 = <strong>$2,100</strong>.</li>
        <li>First-year net: $10,400 − $2,100 = <strong>$8,300</strong>.</li>
        <li>First-year ROI: $8,300 ÷ $2,100 × 100 = <strong>395.24%</strong>.</li>
        <li>Monthly net savings: $10,400 ÷ 12 − $50 = <strong>$816.67</strong>.</li>
        <li>Payback: $1,500 ÷ $816.67 = <strong>1.8 months</strong>.</li>
      </ul>
      <p>
        By the end of year three the task has returned $31,200 in time against $3,300 in total cost. This is why small,
        boring tasks are often the best first automation projects: they are cheap to build and they repeat every week.
      </p>

      <h2>Getting realistic results</h2>
      <p>
        The biggest source of error is optimism about the automation share. Time a few real runs of the task, and count
        how often exceptions come up, such as a missing field, an unusual customer or a file in the wrong format. Those
        exceptions still need a person. It also helps to add a little maintenance time to the monthly cost, because the
        apps your workflow connects to will change their forms and APIs over time. If the numbers still look good with
        conservative inputs, you have a strong case for automating.
      </p>
    </AppPageLayout>
  );
};

export default RoiCalculatorPage;
