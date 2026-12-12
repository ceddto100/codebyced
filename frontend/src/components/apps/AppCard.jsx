import React from 'react';
import { Link } from 'react-router-dom';
import AppIcon from './AppIcon';
import { appPath } from '../../config/apps';

// Card used on the /apps hub and the Projects page App Hub section.
const AppCard = ({ app, headingLevel = 'h2' }) => {
  const Heading = headingLevel;
  return (
    <article className="flex flex-col h-full backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-6 shadow-lg hover:border-cyan-700/60 hover:shadow-cyan-900/20 transition-all duration-300">
      <div className="flex items-center gap-3 mb-4">
        <span className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-glow">
          <AppIcon name={app.icon} className="w-6 h-6" />
        </span>
        <span className="text-xs uppercase tracking-wider text-cyan-300">{app.category}</span>
      </div>
      <Heading className="text-xl font-semibold text-gray-100 mb-2">{app.name}</Heading>
      <p className="text-gray-300 text-improved mb-6 flex-1">{app.shortDescription}</p>
      <Link
        to={appPath(app.slug)}
        className="inline-flex items-center justify-center gap-1 self-start bg-blue-700 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg transition-all duration-300 hover:shadow-lg hover:shadow-cyan-900/30"
        aria-label={`Open ${app.name}`}
      >
        Open <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
};

export default AppCard;
