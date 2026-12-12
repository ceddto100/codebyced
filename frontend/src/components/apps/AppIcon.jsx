import React from 'react';

// Inline SVG icons for the App Hub (keyed by the `icon` field in config/apps.js).
const paths = {
  qr: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2" />
      <path d="M6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6z" />
    </>
  ),
  roi: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M15 9.5c0-1.1-1.3-2-3-2s-3 .9-3 2 1.3 1.8 3 2.2 3 1.1 3 2.3-1.3 2-3 2-3-.9-3-2" />
    </>
  ),
  growth: (
    <>
      <path d="M3 20h18" />
      <path d="M5 16l4-4 3 3 7-7" />
      <path d="M15 8h4v4" />
    </>
  ),
  kelly: (
    <>
      <path d="M12 3v18M3 12h18" opacity="0.35" />
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12L12 3A9 9 0 0 1 19.8 7.5Z" />
    </>
  ),
};

const AppIcon = ({ name, className = 'w-6 h-6' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {paths[name] || paths.qr}
  </svg>
);

export default AppIcon;
