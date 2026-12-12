import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

// ElevenLabs voice agent ("Start a call").
//
// Rendered once, in Layout. It only shows on the routes in ALLOWED_ROUTES. On every
// other route nothing renders and the ElevenLabs script is never requested.
//
// The script is loaded lazily: after window 'load' + an idle callback (setTimeout
// fallback), or immediately when the visitor taps the launcher, whichever comes
// first. It is injected at most once per session.
//
// Under 768px only our own small round launcher shows; the ElevenLabs element is
// mounted only after a tap. On wider screens the widget's most compact variant
// ("tiny") replaces the launcher once the script is ready.
//
// Keep it away from ads: none of the allowed routes contains an AdSense ad unit.
// Never add a route here whose page has an ad slot (<ins class="adsbygoogle">).

// Exact paths, or a prefix ending in "/*" (matches the prefix itself and anything below it).
export const ALLOWED_ROUTES = ['/', '/services', '/services/*', '/automations', '/contact'];

const AGENT_ID = process.env.REACT_APP_ELEVENLABS_AGENT_ID;
const SCRIPT_ID = 'elevenlabs-convai-widget-script';
const SCRIPT_SRC = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
const ELEMENT_TAG = 'elevenlabs-convai';
const MOBILE_QUERY = '(max-width: 767px)';
const BODY_CLASS = 'has-voice-agent';
const IDLE_FALLBACK_MS = 3000;

export const isVoiceAgentRoute = (pathname) => {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return ALLOWED_ROUTES.some((route) => {
    if (route.endsWith('/*')) {
      const base = route.slice(0, -2);
      return path === base || path.startsWith(`${base}/`);
    }
    return path === route;
  });
};

// Shared for the whole session: the script is injected only once.
let scriptPromise = null;

const loadScript = () => {
  if (scriptPromise) return scriptPromise;
  if (typeof window === 'undefined' || !window.customElements) {
    return Promise.resolve(false);
  }
  if (window.customElements.get(ELEMENT_TAG)) {
    scriptPromise = Promise.resolve(true);
    return scriptPromise;
  }
  scriptPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.id = SCRIPT_ID;
    s.src = SCRIPT_SRC;
    s.async = true;
    s.type = 'text/javascript';
    s.onload = () => resolve(true);
    // Fail silently: the launcher simply stays a no-op and the page is unaffected.
    s.onerror = () => {
      s.remove();
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
};

// Runs cb after the window 'load' event and the next idle period.
// Returns a cancel function.
const whenPageIdle = (cb) => {
  let cancelled = false;
  let idleId = null;
  let timeoutId = null;

  const schedule = () => {
    if (cancelled) return;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(() => !cancelled && cb(), { timeout: IDLE_FALLBACK_MS });
    } else {
      timeoutId = window.setTimeout(() => !cancelled && cb(), IDLE_FALLBACK_MS);
    }
  };

  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });

  return () => {
    cancelled = true;
    window.removeEventListener('load', schedule);
    if (idleId !== null && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  };
};

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(MOBILE_QUERY).matches
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);
      else mql.removeListener(onChange);
    };
  }, []);
  return isMobile;
};

const PhoneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const VoiceAgentWidget = () => {
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const allowed = !!AGENT_ID && isVoiceAgentRoute(pathname);

  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  // Set when the visitor taps the launcher; the widget then opens expanded.
  const [activated, setActivated] = useState(false);
  const [loading, setLoading] = useState(false);
  const elementRef = useRef(null);

  const requestScript = useCallback(() => {
    return loadScript().then((ok) => {
      if (ok) setScriptReady(true);
      else setScriptFailed(true);
      return ok;
    });
  }, []);

  // Lazy load after page load + idle, only on allowed routes.
  useEffect(() => {
    if (!allowed || scriptReady || scriptFailed) return undefined;
    return whenPageIdle(requestScript);
  }, [allowed, scriptReady, scriptFailed, requestScript]);

  // Mobile shows only our launcher until it is tapped; desktop mounts the compact widget.
  const shouldMount = allowed && scriptReady && (activated || !isMobile);

  // Mount/unmount the <elevenlabs-convai> element.
  useEffect(() => {
    if (!shouldMount) {
      if (elementRef.current) {
        elementRef.current.remove();
        elementRef.current = null;
      }
      return;
    }
    if (elementRef.current) return;
    const el = document.createElement(ELEMENT_TAG);
    el.setAttribute('agent-id', AGENT_ID);
    el.setAttribute('variant', 'tiny');
    el.setAttribute('placement', 'bottom-right');
    el.setAttribute('default-expanded', activated ? 'true' : 'false');
    // The widget's own :host styles make this element a full-viewport fixed layer
    // (position: fixed; inset: 0; z-index: 1000) that positions everything inside it.
    // Don't touch position; only lower z-index to stay below the navbar / mobile menu (z-50).
    el.style.zIndex = '40';
    document.body.appendChild(el);
    elementRef.current = el;
    setLoading(false);
  }, [shouldMount, activated]);

  // Remove the element when Layout unmounts.
  useEffect(() => () => {
    if (elementRef.current) {
      elementRef.current.remove();
      elementRef.current = null;
    }
  }, []);

  // Reserve space at the bottom of the page so the launcher doesn't hide the last content.
  useEffect(() => {
    if (!allowed || scriptFailed) return undefined;
    document.body.classList.add(BODY_CLASS);
    return () => document.body.classList.remove(BODY_CLASS);
  }, [allowed, scriptFailed]);

  const onLauncherClick = () => {
    setActivated(true);
    setLoading(true);
    requestScript().then((ok) => {
      if (!ok) setLoading(false);
    });
  };

  const showLauncher = allowed && !scriptFailed && !shouldMount;
  if (!showLauncher) return null;

  return (
    <button
      type="button"
      onClick={onLauncherClick}
      aria-label="Start a voice call with the CodeByCed assistant"
      title="Start a call"
      disabled={loading}
      className="voice-agent-launcher fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-accent text-gray-900 shadow-lg shadow-cyan-500/30 transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:opacity-80"
    >
      {loading ? (
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-900 border-t-transparent" aria-hidden="true" />
      ) : (
        <PhoneIcon />
      )}
    </button>
  );
};

export default VoiceAgentWidget;
