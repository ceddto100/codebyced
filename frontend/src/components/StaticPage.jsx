import React from 'react';
import { Helmet } from 'react-helmet';
import PageLayout from './PageLayout';

// Shared layout for text-heavy pages (About, Contact, Privacy Policy, Terms...).
const StaticPage = ({ title, description, path, heading, updated, children }) => (
  <PageLayout>
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={`https://codebyced.com${path}`} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={`https://codebyced.com${path}`} />
    </Helmet>

    <div className="max-w-3xl mx-auto px-4 py-12">
      <article className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-6 md:p-10">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 text-gray-100">{heading}</h1>
        {updated && <p className="text-sm text-gray-400 mb-8">Last updated: {updated}</p>}
        <div className="prose prose-invert max-w-none prose-a:text-blue-400 hover:prose-a:text-blue-300">
          {children}
        </div>
      </article>
    </div>
  </PageLayout>
);

export default StaticPage;
