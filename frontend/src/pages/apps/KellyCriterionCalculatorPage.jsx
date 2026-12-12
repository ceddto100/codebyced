import React, { useMemo, useState } from 'react';
import AppPageLayout from '../../components/apps/AppPageLayout';
import {
  useFormState,
  NumberField,
  TextField,
  SelectField,
  SegmentedField,
  Tabs,
  ResetButton,
  Stat,
  FixInputsNotice,
} from '../../components/apps/FormControls';
import {
  oddsToDecimal,
  decimalToOddsString,
  kellyFromOdds,
  kellyForInvesting,
  KELLY_FRACTIONS,
} from '../../lib/calculators';
import { formatCurrency, formatPercent, parseNumberInput } from '../../lib/format';

// NOTE: this page is noindex (see `indexable: false` in config/apps.js) and is
// left out of sitemap.xml. Remove noindex after AdSense approval.

const DEFAULTS = {
  oddsFormat: 'decimal',
  odds: '2.00',
  winProb: '55',
  bankroll: '1000',
  gain: '50',
  loss: '50',
  fraction: 'half',
};

const ODDS_FORMATS = [
  { value: 'american', label: 'American (+150 / −200)' },
  { value: 'decimal', label: 'Decimal (2.50)' },
  { value: 'fractional', label: 'Fractional (3/2)' },
];

const ODDS_PLACEHOLDER = { american: 'e.g. +150 or -200', decimal: 'e.g. 2.50', fractional: 'e.g. 3/2' };

const FAQS = [
  {
    q: 'What does the Kelly criterion tell me?',
    a: 'It gives the fraction of your bankroll that maximizes long-run growth for a repeated opportunity with a known win probability and payoff. Stake less and your bankroll grows more slowly than it could; stake more and growth slows down again while the risk of deep drawdowns rises sharply.',
  },
  {
    q: 'Why do most people use half or quarter Kelly?',
    a: 'Full Kelly assumes your win probability is exactly right. In practice estimates are uncertain, and overestimating your edge with full Kelly leads to oversized positions. Half Kelly keeps about three quarters of the growth rate with much smaller swings, and quarter Kelly is gentler still. That trade-off is why fractional Kelly is the common default.',
  },
  {
    q: 'What do implied probability and edge mean here?',
    a: 'In odds mode, implied probability is 1 divided by the decimal odds: the win rate the price assumes. In investing mode it is the break-even win rate, loss ÷ (gain + loss). Edge is your expected profit per $1 at risk. A positive edge means your estimate beats the break-even point; zero or negative means there is no edge and Kelly recommends no position.',
  },
  {
    q: 'Why can investing mode show more than 100%?',
    a: 'When average losses are small relative to the amount invested, for example with a tight stop-loss, the formula can call for more than your whole bankroll, which would require leverage. The calculator caps the dollar amount at your bankroll and flags it. Treat any very large result as a sign to double-check your inputs and to size down.',
  },
  {
    q: 'Does this calculator store my data?',
    a: 'No. Everything runs in your browser. Nothing you type is saved, logged or sent anywhere.',
  },
];

const KellyCriterionCalculatorPage = () => {
  const [mode, setMode] = useState('odds');
  const [values, setField, reset] = useFormState(DEFAULTS);

  const fraction = KELLY_FRACTIONS[values.fraction].multiplier;

  const changeOddsFormat = (next) => {
    const { decimal } = oddsToDecimal(values.odds, values.oddsFormat);
    setField('oddsFormat', next);
    setField('odds', decimal ? decimalToOddsString(decimal, next) : '');
  };

  const computed = useMemo(() => {
    const errors = {};
    const p = parseNumberInput(values.winProb, { label: 'Win probability', min: 0.01, max: 99.99 });
    const bank = parseNumberInput(values.bankroll, { label: 'Bankroll', min: 0, max: 1e12 });
    if (p.error) errors.winProb = p.error;
    if (bank.error) errors.bankroll = bank.error;

    if (mode === 'odds') {
      const o = oddsToDecimal(values.odds, values.oddsFormat);
      if (o.error) errors.odds = o.error;
      if (Object.keys(errors).length) return { errors, result: null };
      return {
        errors,
        decimal: o.decimal,
        result: kellyFromOdds({ decimalOdds: o.decimal, winProbPct: p.value, bankroll: bank.value, fraction }),
      };
    }

    const g = parseNumberInput(values.gain, { label: 'Average gain', min: 0.01, max: 100000 });
    const l = parseNumberInput(values.loss, { label: 'Average loss', min: 0.01, max: 100 });
    if (g.error) errors.gain = g.error;
    if (l.error) errors.loss = l.error;
    if (Object.keys(errors).length) return { errors, result: null };
    return {
      errors,
      result: kellyForInvesting({ winProbPct: p.value, avgGainPct: g.value, avgLossPct: l.value, bankroll: bank.value, fraction }),
    };
  }, [mode, values, fraction]);

  const { errors, result } = computed;
  const fractionLabel = KELLY_FRACTIONS[values.fraction].label;

  const tool = (
    <section aria-label="Kelly criterion calculator" className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-2 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-100">Your position</h2>
          <ResetButton onClick={reset} />
        </div>
        <Tabs
          id="kelly"
          label="Calculator mode"
          active={mode}
          onChange={setMode}
          tabs={[
            { value: 'odds', label: 'Odds mode' },
            { value: 'invest', label: 'Investing mode' },
          ]}
        />
        <form
          id="kelly-panel"
          role="tabpanel"
          aria-labelledby={`kelly-tab-${mode}`}
          className="space-y-5"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          {mode === 'odds' ? (
            <>
              <SelectField id="kelly-format" label="Odds format" value={values.oddsFormat} onChange={changeOddsFormat} options={ODDS_FORMATS} />
              <TextField
                id="kelly-odds"
                label="Odds"
                value={values.odds}
                onChange={(v) => setField('odds', v)}
                error={errors.odds}
                placeholder={ODDS_PLACEHOLDER[values.oddsFormat]}
                hint={computed.decimal ? `Net payout b = ${(computed.decimal - 1).toFixed(3)} per $1 staked` : undefined}
              />
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField id="kelly-gain" label="Average gain when right" value={values.gain} onChange={(v) => setField('gain', v)} error={errors.gain} suffix="%" placeholder="e.g. 50" />
              <NumberField id="kelly-loss" label="Average loss when wrong" value={values.loss} onChange={(v) => setField('loss', v)} error={errors.loss} suffix="%" placeholder="e.g. 50" />
            </div>
          )}
          <NumberField id="kelly-p" label="Win probability" value={values.winProb} onChange={(v) => setField('winProb', v)} error={errors.winProb} suffix="%" placeholder="e.g. 55" hint="Your honest estimate of how often this works out." />
          <NumberField id="kelly-bankroll" label="Bankroll" value={values.bankroll} onChange={(v) => setField('bankroll', v)} error={errors.bankroll} prefix="$" placeholder="e.g. 1000" />
          <SegmentedField
            name="kelly-fraction"
            legend="Kelly fraction"
            value={values.fraction}
            onChange={(v) => setField('fraction', v)}
            options={Object.entries(KELLY_FRACTIONS).map(([value, f]) => ({ value, label: f.label.replace(' Kelly', '') }))}
          />
        </form>
      </div>

      <div className="lg:col-span-3 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Results</h2>
        <div aria-live="polite" aria-atomic="true" className="space-y-4">
          {!result ? (
            <FixInputsNotice />
          ) : (
            <>
              {!result.hasEdge && (
                <div className="rounded-xl border border-yellow-600/40 bg-yellow-900/20 p-4 text-yellow-100 font-medium">
                  No edge: Kelly says don&apos;t take this position.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Stat label={`Amount to stake (${fractionLabel})`} value={formatCurrency(result.amount)} highlight sub={result.cappedAtBankroll ? 'Capped at your full bankroll' : undefined} />
                <Stat label={`${fractionLabel} %`} value={formatPercent(result.selectedPct)} highlight sub="of bankroll" />
                <Stat label="Full Kelly %" value={formatPercent(result.fullKellyPct)} />
                <Stat
                  label={mode === 'odds' ? 'Implied probability' : 'Break-even win rate'}
                  value={formatPercent(result.impliedProbPct)}
                />
                <Stat label="Edge" value={formatPercent(result.edgePct)} sub={mode === 'odds' ? 'Expected profit per $1 staked' : 'Expected return per $1 at risk'} />
              </div>
              {result.aggressive && (
                <div className="rounded-xl border border-orange-500/40 bg-orange-900/20 p-4 text-sm text-orange-100" role="note">
                  <strong>Heads up:</strong> full Kelly is above 25% of your bankroll. That is very aggressive and small errors in your
                  win probability can cause large drawdowns. Consider half or quarter Kelly.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );

  return (
    <AppPageLayout
      slug="kelly-criterion-calculator"
      metaTitle="Kelly Criterion Calculator for Position Sizing | CodeByCed"
      metaDescription="Free Kelly criterion calculator for bankroll and position sizing. Enter odds or average gain and loss, your win probability and bankroll to see full, half and quarter Kelly."
      heading="Kelly Criterion Calculator"
      intro="Work out how much of your bankroll to put into a position, based on your win probability and the payoff, using the Kelly formula."
      tool={tool}
      faqs={FAQS}
      disclaimer
    >
      <h2>How to use this tool</h2>
      <p>
        The calculator has two modes, depending on how your opportunity is priced. Use the tabs (or the left and right
        arrow keys once a tab is focused) to switch between them.
      </p>
      <ul>
        <li>
          <strong>Odds mode</strong> is for any wager with a fixed payout quoted as odds, such as a prediction market
          contract or a game of chance. Pick the odds format you have (American, decimal or fractional), type the odds,
          and enter your estimated win probability.
        </li>
        <li>
          <strong>Investing mode</strong> is for trades and investments where you win or lose a percentage of the
          amount you put in. Enter your average gain when a position works, your average loss when it does not, and how
          often you expect to be right. A trading journal is the best source for these numbers.
        </li>
      </ul>
      <p>
        In both modes, enter your bankroll (the money you have set aside for this activity, not your net worth) and
        choose a Kelly fraction. The results show the full Kelly percentage, the percentage for your chosen fraction,
        the dollar amount, the implied or break-even probability, and your edge. Reset puts the example values back.
      </p>

      <h2>How it works</h2>
      <p>
        The Kelly criterion, published by John L. Kelly Jr. at Bell Labs in 1956, finds the stake size that maximizes the
        expected logarithm of wealth, which is the same as maximizing long-run growth. Let <code>p</code> be the win
        probability and <code>q = 1 − p</code> the loss probability.
      </p>
      <p>
        <strong>Odds mode.</strong> Convert the odds to decimal odds, then to net odds <code>b = decimal − 1</code>{' '}
        (the profit per $1 staked). American +150 becomes 2.50, −200 becomes 1.50, and fractional 3/2 becomes 2.50. The
        optimal fraction is:
      </p>
      <p><code>f* = (b·p − q) ÷ b</code></p>
      <p>
        Implied probability is <code>1 ÷ decimal odds</code>, and edge is <code>b·p − q</code>, the expected profit per $1.
      </p>
      <p>
        <strong>Investing mode.</strong> With average gain <code>b</code> and average loss <code>a</code> as fractions of
        the amount invested, the optimal fraction is:
      </p>
      <p><code>f* = p/a − q/b</code></p>
      <p>
        The break-even win rate is <code>a ÷ (a + b)</code> and the edge is <code>p·b − q·a</code>. In either mode, if{' '}
        <code>f*</code> is zero or negative there is no edge, and the right position size is zero. Your chosen fraction
        then scales <code>f*</code>: half Kelly is <code>0.5 × f*</code>, quarter Kelly is <code>0.25 × f*</code>.
      </p>

      <h2>Worked example with the default numbers</h2>
      <p>
        In odds mode the defaults are decimal odds of 2.00, a 55% win probability, a $1,000 bankroll and half Kelly.
        Decimal 2.00 means you win $1 for every $1 staked, so <code>b = 1</code>.
      </p>
      <ul>
        <li>Full Kelly: (1 × 0.55 − 0.45) ÷ 1 = 0.10, or <strong>10.00%</strong> of the bankroll.</li>
        <li>Half Kelly: 0.5 × 10% = <strong>5.00%</strong>, which is <strong>$50.00</strong> of $1,000.</li>
        <li>Implied probability: 1 ÷ 2.00 = <strong>50.00%</strong>. Your 55% estimate beats it by five points.</li>
        <li>Edge: 1 × 0.55 − 0.45 = <strong>10.00%</strong> expected profit per $1 staked.</li>
      </ul>
      <p>
        Switch to investing mode and the defaults are a 50% average gain, a 50% average loss and the same 55% win rate.
        That gives <code>f*</code> = 0.55 ÷ 0.5 − 0.45 ÷ 0.5 = 0.20, so full Kelly is 20% and half Kelly is 10%, or $100.
      </p>

      <h2>Using Kelly responsibly</h2>
      <p>
        Kelly is only as good as your probability estimate. If you think you win 55% of the time but the true figure is
        52%, full Kelly will overbet, and overbetting by a factor of two drives long-run growth toward zero. Fractional
        Kelly, conservative estimates and a cap on any single position are simple ways to protect yourself. Never size a
        position with money you cannot afford to lose.
      </p>
    </AppPageLayout>
  );
};

export default KellyCriterionCalculatorPage;
