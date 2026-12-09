import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import PageLayout from '../../components/PageLayout';

const NotFoundPage = () => (
  <PageLayout>
    <Helmet>
      <title>Page not found | CodeByCed</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <h1 className="text-5xl font-bold mb-4 text-gray-100">404</h1>
      <p className="text-xl text-gray-300 mb-8">Sorry, that page doesn’t exist or has moved.</p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link to="/" className="px-5 py-2.5 rounded-lg bg-blue-700 text-white hover:bg-blue-600">Go home</Link>
        <Link to="/blog" className="px-5 py-2.5 rounded-lg border border-gray-600 text-gray-200 hover:bg-gray-800">Read the blog</Link>
      </div>
    </div>
  </PageLayout>
);

export default NotFoundPage;
