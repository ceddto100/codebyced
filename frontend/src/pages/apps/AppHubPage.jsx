import React from 'react';
import { Helmet } from 'react-helmet';
import PageLayout from '../../components/PageLayout';
import AppCard from '../../components/apps/AppCard';
import { APPS, APP_HUB, appPath } from '../../config/apps';

const SITE_URL = 'https://codebyced.com';
const TITLE = 'Free Business & Finance Tools: QR, ROI, Interest | CodeByCed';
const DESCRIPTION =
  'Free online tools from CodeByCed: a QR code generator, an automation ROI calculator, a compound interest calculator and a Kelly criterion calculator. No sign-up, nothing stored.';

const AppHubPage = () => {
  const url = `${SITE_URL}${APP_HUB.path}`;
  const listLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: APP_HUB.title,
    url,
    description: DESCRIPTION,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: APPS.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}${appPath(a.slug)}`,
        name: a.name,
      })),
    },
  };

  return (
    <PageLayout>
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={`${SITE_URL}/automation_header.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESCRIPTION} />
        <script type="application/ld+json">{JSON.stringify(listLd)}</script>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 py-10">
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-100">{APP_HUB.title}</h1>
          <p className="text-lg text-gray-300 text-improved max-w-3xl mx-auto">
            Simple, fast tools for everyday business and money questions. Make a QR code, check whether an automation
            is worth building, or see how savings grow over time. Every tool is free, needs no account, and runs
            entirely in your browser.
          </p>
        </header>

        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {APPS.map((app) => (
            <li key={app.slug}>
              <AppCard app={app} />
            </li>
          ))}
        </ul>

        <section className="mt-14 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-6 md:p-10">
          <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-li:text-gray-300 prose-headings:text-gray-100">
            <h2>Why I built these tools</h2>
            <p>
              I build automations, websites and apps for small businesses, and the same few questions come up again and
              again. Can you make me a QR code for my menu? Is it worth paying to automate this? How much will this
              account be worth in ten years? Instead of answering them one at a time, I turned them into tools anyone
              can use.
            </p>
            <h2>What makes them different</h2>
            <ul>
              <li><strong>Private by design.</strong> All calculations and QR codes are generated on your device. Nothing you type is stored or sent to a server.</li>
              <li><strong>No sign-up, no watermarks.</strong> Download your QR code as PNG or SVG and use it however you like.</li>
              <li><strong>Transparent math.</strong> Every calculator explains its formula and walks through a worked example, so you can check the numbers yourself.</li>
              <li><strong>Works on any device.</strong> The tools are built for phones as well as desktops, and every control works with a keyboard and screen reader.</li>
            </ul>
            <h2>Choosing the right tool</h2>
            <p>
              Use the <strong>QR Code Generator</strong> for links, Wi-Fi access, digital business cards and email
              shortcuts. Use the <strong>Automation ROI Calculator</strong> before you spend money on a workflow to see
              the payback period. Use the <strong>Compound Interest Calculator</strong> to plan savings goals with
              regular deposits. Use the <strong>Kelly Criterion Calculator</strong> to think about position size when
              you know your odds and payoff. The calculators are for education and planning only, not financial advice.
            </p>
          </div>
        </section>
      </div>
    </PageLayout>
  );
};

export default AppHubPage;
