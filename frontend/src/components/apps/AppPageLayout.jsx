import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import PageLayout from '../PageLayout';
import AppIcon from './AppIcon';
import { APPS, APP_HUB, appPath, getApp } from '../../config/apps';

const SITE_URL = 'https://codebyced.com';
const DEFAULT_OG_IMAGE = `${SITE_URL}/automation_header.png`;

/**
 * Shared shell for every App Hub tool page:
 * SEO head (title, description, canonical, Open Graph, FAQPage JSON-LD) →
 * breadcrumb → H1 → one-sentence intro → tool → written content → FAQ → related apps.
 */
const AppPageLayout = ({
  slug,
  metaTitle,
  metaDescription,
  heading,
  headingAside,
  intro,
  tool,
  children,
  faqs = [],
  disclaimer = false,
  ogImage = DEFAULT_OG_IMAGE,
}) => {
  const app = getApp(slug);
  const url = `${SITE_URL}${appPath(slug)}`;
  const noindex = app && !app.indexable;

  const faqLd = faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }
    : null;

  const appLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: app ? app.name : heading,
    url,
    description: metaDescription,
    applicationCategory: app && app.category === 'Utility' ? 'UtilitiesApplication' : 'FinanceApplication',
    operatingSystem: 'Any (runs in your browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Person', name: 'Cedrick Carter', url: `${SITE_URL}/about` },
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Apps', item: `${SITE_URL}${APP_HUB.path}` },
      { '@type': 'ListItem', position: 3, name: app ? app.name : heading, item: url },
    ],
  };

  const related = APPS.filter((a) => a.slug !== slug);

  return (
    <PageLayout>
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        {/* Remove noindex after AdSense approval. (Driven by `indexable` in config/apps.js.) */}
        {noindex && <meta name="robots" content="noindex, follow" />}
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={ogImage} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(appLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbLd)}</script>
        {faqLd && <script type="application/ld+json">{JSON.stringify(faqLd)}</script>}
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-10">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-400 mb-6">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/" className="hover:text-white transition-colors">Home</Link>
            </li>
            <li aria-hidden="true">›</li>
            <li>
              <Link to={APP_HUB.path} className="hover:text-white transition-colors">Apps</Link>
            </li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="text-gray-200">{app ? app.name : heading}</li>
          </ol>
        </nav>

        <header className="mb-8">
          <div className="flex items-center gap-4">
            {headingAside}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-100">{heading}</h1>
          </div>
          <p className="mt-3 text-lg text-gray-300 text-improved max-w-3xl">{intro}</p>
        </header>

        {tool}

        {disclaimer && (
          <p className="mt-4 text-sm text-gray-400">
            <Link to="/disclaimer" className="underline decoration-dotted hover:text-white">
              For educational purposes only. Not financial advice.
            </Link>
          </p>
        )}

        <article className="mt-12 backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-6 md:p-10">
          <div className="prose prose-invert max-w-none prose-a:text-blue-400 hover:prose-a:text-blue-300 prose-headings:text-gray-100 prose-p:text-gray-300 prose-li:text-gray-300 prose-code:text-cyan-300 prose-code:before:content-none prose-code:after:content-none [&_code]:[overflow-wrap:anywhere]">
            {children}

            {faqs.length > 0 && (
              <section aria-labelledby="faq-heading">
                <h2 id="faq-heading">Frequently asked questions</h2>
                {faqs.map((f) => (
                  <div key={f.q}>
                    <h3>{f.q}</h3>
                    <p>{f.a}</p>
                  </div>
                ))}
              </section>
            )}
          </div>
        </article>

        <section className="mt-12" aria-labelledby="more-apps-heading">
          <div className="flex items-center justify-between mb-4">
            <h2 id="more-apps-heading" className="text-2xl font-bold text-gray-100">More free tools</h2>
            <Link to={APP_HUB.path} className="text-cyan-400 hover:text-cyan-300 text-sm">View all apps →</Link>
          </div>
          <ul className="grid sm:grid-cols-3 gap-4">
            {related.map((a) => (
              <li key={a.slug}>
                <Link
                  to={appPath(a.slug)}
                  className="flex items-center gap-3 h-full backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-4 hover:border-cyan-700/60 transition-all"
                >
                  <span className="inline-flex shrink-0 items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                    <AppIcon name={a.icon} className="w-5 h-5" />
                  </span>
                  <span className="text-gray-100 font-medium">{a.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageLayout>
  );
};

export default AppPageLayout;
