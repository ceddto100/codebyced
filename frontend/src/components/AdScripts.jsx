import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AD_SCRIPTS, isAdRoute, isAdminPath } from '../config/adScripts';
import useAdsAllowed from '../hooks/useAdsAllowed';

// Loads the ad scripts allowed on the current route (see config/adScripts.js).
//
// Removing a <script> tag doesn't undo what it already did (overlays, click
// handlers, timers), and in-app links don't reload the page. So when a visitor
// moves from an ad page to a page where a loaded script isn't allowed, such as the
// home page, the new page is held back and loaded fresh, without the ads.
//
// They only load once the visitor's location is confirmed as allowed (useAdsAllowed).
//
// Ad scripts share this origin, so they could read the admin token. They never load
// while an admin is signed in, and their service workers are removed on admin pages.

const ADMIN_TOKEN_KEY = 'admin_token';

// Scripts injected since the last full page load.
const loaded = new Set();

const isAdmin = () => !!localStorage.getItem(ADMIN_TOKEN_KEY);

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

// The site has no service worker of its own, so any that exist came from an ad script.
// A worker that controls this page keeps doing so until the page is loaded again.
const removeServiceWorkers = async () => {
  if (!('serviceWorker' in navigator)) return;
  const controlled = !!navigator.serviceWorker.controller;
  const registrations = await navigator.serviceWorker.getRegistrations();
  const removed = await Promise.all(registrations.map((r) => r.unregister()));
  if (controlled && removed.some(Boolean)) window.location.reload();
};

const AdScripts = ({ children }) => {
  const { pathname } = useLocation();
  const admin = isAdmin();
  const adminArea = admin || isAdminPath(pathname);
  const mustReload = AD_SCRIPTS.some(
    ({ id, routes }) => loaded.has(id) && (admin || !isAdRoute(pathname, routes))
  );

  const wantsAds = !mustReload && !admin && AD_SCRIPTS.some(({ routes }) => isAdRoute(pathname, routes));
  const adsAllowed = useAdsAllowed(wantsAds);

  useLayoutEffect(() => {
    // The router has already updated the URL, so this loads the new page.
    if (mustReload) window.location.reload();
  }, [mustReload]);

  useEffect(() => {
    if (!adsAllowed) return;
    AD_SCRIPTS.filter(({ routes }) => isAdRoute(pathname, routes)).forEach(inject);
  }, [adsAllowed, pathname]);

  useEffect(() => {
    if (adminArea) removeServiceWorkers().catch(() => {});
  }, [adminArea]);

  // Signing in from another tab: clear any ads already running in this one.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === ADMIN_TOKEN_KEY && e.newValue && loaded.size) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return mustReload ? null : children;
};

export default AdScripts;
