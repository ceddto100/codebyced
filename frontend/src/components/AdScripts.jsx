import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AD_SCRIPTS, isAdRoute } from '../config/adScripts';

// Loads the ad scripts allowed on the current route (see config/adScripts.js).
//
// Removing a <script> tag doesn't undo what it already did (overlays, click
// handlers, timers), and in-app links don't reload the page. So when a visitor
// moves from an ad page to a page where a loaded script isn't allowed, such as the
// home page, the new page is held back and loaded fresh, without the ads.

// Scripts injected since the last full page load.
const loaded = new Set();

const inject = ({ id, src, attrs = {} }) => {
  if (loaded.has(id)) return;
  loaded.add(id);
  const s = document.createElement('script');
  s.id = id;
  s.src = src;
  s.async = true;
  Object.entries(attrs).forEach(([name, value]) => s.setAttribute(name, value));
  document.body.appendChild(s);
};

const AdScripts = ({ children }) => {
  const { pathname } = useLocation();
  const mustReload = AD_SCRIPTS.some(({ id, routes }) => loaded.has(id) && !isAdRoute(pathname, routes));

  useLayoutEffect(() => {
    // The router has already updated the URL, so this loads the new page.
    if (mustReload) window.location.reload();
  }, [mustReload]);

  useEffect(() => {
    if (mustReload) return;
    AD_SCRIPTS.filter(({ routes }) => isAdRoute(pathname, routes)).forEach(inject);
  }, [mustReload, pathname]);

  return mustReload ? null : children;
};

export default AdScripts;
