import React from 'react';
import { useLocation } from 'react-router-dom';
import { DIRECT_LINK, isAdRoute } from '../config/adScripts';
import useAdsAllowed from '../hooks/useAdsAllowed';

// Labelled ad link. Keep the "Sponsored" label and rel, and don't attach the URL to
// ordinary buttons or links: visitors should always know they are opening an ad.
const SponsoredLink = () => {
  const { pathname } = useLocation();
  const show = useAdsAllowed(isAdRoute(pathname, DIRECT_LINK.routes));
  if (!show) return null;

  return (
    <aside aria-label="Sponsored" className="mt-12 rounded-lg border border-gray-800 bg-gray-900/80 p-6 text-center">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">Sponsored</p>
      {/* noreferrer is left out so the ad network can attribute the click; noopener covers security. */}
      {/* eslint-disable-next-line react/jsx-no-target-blank */}
      <a
        href={DIRECT_LINK.url}
        target="_blank"
        rel="sponsored nofollow noopener"
        className="font-medium text-cyan-400 hover:text-cyan-300"
      >
        See an offer from our ad partner
      </a>
      <p className="mt-2 text-sm text-gray-400">Opens an ad in a new tab.</p>
    </aside>
  );
};

export default SponsoredLink;
