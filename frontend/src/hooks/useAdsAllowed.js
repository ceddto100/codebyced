import { useEffect, useState } from 'react';

// Whether the ad network's ads may show for this visitor's location (see
// api/ads-allowed.js). False until confirmed, and false if the check fails.

// Shared, so the check runs once per page load.
let request = null;

const checkAdsAllowed = () => {
  if (!request) {
    request = fetch('/api/ads-allowed')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data) => data.allowed === true)
      .catch(() => {
        request = null; // try again on the next ad page
        return false;
      });
  }
  return request;
};

const useAdsAllowed = (enabled) => {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    checkAdsAllowed().then((result) => active && setAllowed(result));
    return () => {
      active = false;
    };
  }, [enabled]);

  return enabled && allowed;
};

export default useAdsAllowed;
