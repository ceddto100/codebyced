// Single source of truth for the App Hub.
// The /apps hub grid, the "Apps" nav link, the Projects page "App Hub" section
// and the related-apps strip on each tool page all read from this list.
// To add an app: add an entry here, create its page, and add its <Route> in App.js.
// (Server-side titles and sitemap entries live in backend/seo/pages.js.)

export const APP_HUB = {
  path: '/apps',
  navLabel: 'Apps',
  title: 'Free Business & Finance Tools',
};

/**
 * @typedef {Object} AppConfig
 * @property {string} slug
 * @property {string} name
 * @property {string} shortDescription   One line, shown on cards.
 * @property {'qr'|'roi'|'growth'|'kelly'} icon
 * @property {string} category
 * @property {boolean} indexable         false = noindex + left out of sitemap.xml
 */

/** @type {AppConfig[]} Order here is the order on the hub (QR first). */
export const APPS = [
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    shortDescription: 'Make QR codes for links, text, contacts, Wi-Fi and email, with your colors and logo.',
    icon: 'qr',
    category: 'Utility',
    indexable: true,
  },
  {
    slug: 'roi-calculator',
    name: 'Automation ROI Calculator',
    shortDescription: 'See how many hours and dollars automating a repetitive task could save each year.',
    icon: 'roi',
    category: 'Business',
    indexable: true,
  },
  {
    slug: 'compound-interest-calculator',
    name: 'Compound Interest Calculator',
    shortDescription: 'Project how savings grow with regular contributions, compounding and time.',
    icon: 'growth',
    category: 'Finance',
    indexable: true,
  },
  {
    slug: 'kelly-criterion-calculator',
    name: 'Kelly Criterion Calculator',
    shortDescription: 'Size a position from your win probability and payoff using the Kelly formula.',
    icon: 'kelly',
    category: 'Finance',
    // Remove noindex after AdSense approval (then set this to true and add it to backend/seo/pages.js sitemap).
    indexable: false,
  },
];

export const appPath = (slug) => `${APP_HUB.path}/${slug}`;

export const getApp = (slug) => APPS.find((a) => a.slug === slug);
