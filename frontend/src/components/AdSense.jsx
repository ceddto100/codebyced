import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Loads the Google AdSense script (Auto ads). Never on admin pages.
// REACT_APP_ADSENSE_PUBLISHER_ID can override the publisher id at build time.
const PUBLISHER_ID = (process.env.REACT_APP_ADSENSE_PUBLISHER_ID || 'pub-2813236756414009').trim().replace(/^ca-/, '');
const SCRIPT_ID = 'adsbygoogle-js';

const AdSense = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!PUBLISHER_ID || pathname.startsWith('/admin')) return;
    if (document.getElementById(SCRIPT_ID)) return;

    if (!document.querySelector('meta[name="google-adsense-account"]')) {
      const meta = document.createElement('meta');
      meta.name = 'google-adsense-account';
      meta.content = `ca-${PUBLISHER_ID}`;
      document.head.appendChild(meta);
    }

    const s = document.createElement('script');
    s.id = SCRIPT_ID;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${PUBLISHER_ID}`;
    document.head.appendChild(s);
  }, [pathname]);

  return null;
};

export default AdSense;
