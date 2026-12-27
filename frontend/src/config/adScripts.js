// Third-party ad network scripts (everything except Google AdSense, whose tag
// lives in public/index.html).
//
// RULE: these ads never run on the home page. isAdRoute() enforces it even if "/"
// is added to a route list by mistake.
//
// To add a script, append an entry to AD_SCRIPTS. Never paste ad tags into
// public/index.html: that file is served for every page, the home page included.

// Exact paths, or a prefix ending in "/*" (matches the prefix itself and anything below it).
export const CONTENT_ROUTES = ['/blog/*', '/tools', '/apps/*'];
// For full-screen ads: leaves out the apps, where they would interrupt someone using a tool.
export const READING_ROUTES = ['/blog/*', '/tools'];

export const AD_SCRIPTS = [
  {
    id: 'ad-zone-12578194',
    src: 'https://5gvci.com/act/files/tag.min.js?z=12578194',
    attrs: { 'data-cfasync': 'false' },
    routes: CONTENT_ROUTES
  },
  {
    // Vignette (full-screen) ad
    id: 'ad-zone-12578215',
    src: 'https://n6wxm.com/vignette.min.js',
    attrs: { 'data-zone': '12578215' },
    routes: READING_ROUTES
  },
  {
    // Appears to be an in-page push (small banner) ad
    id: 'ad-zone-12578216',
    src: 'https://nap5k.com/tag.min.js',
    attrs: { 'data-zone': '12578216' },
    routes: CONTENT_ROUTES
  }
];

// Ad network "direct link", shown by components/SponsoredLink.jsx.
export const DIRECT_LINK = {
  url: 'https://uplcm.com/4/12578219',
  routes: READING_ROUTES
};

const normalizePath = (pathname) => pathname.toLowerCase().replace(/\/+$/, '') || '/';

export const isAdRoute = (pathname, routes) => {
  const path = normalizePath(pathname);
  if (path === '/') return false;
  return routes.some((route) => {
    if (route.endsWith('/*')) {
      const base = route.slice(0, -2);
      return path === base || path.startsWith(`${base}/`);
    }
    return path === route;
  });
};

export const isAdminPath = (pathname) => {
  const path = normalizePath(pathname);
  return path === '/admin' || path.startsWith('/admin/');
};
