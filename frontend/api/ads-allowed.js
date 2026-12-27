// GET /api/ads-allowed -> { allowed: boolean }
//
// Tells the browser whether the ad network's ads may show for this visitor. They are
// off where consent is required before ad tracking, because these ads don't wait for
// Google's consent message. Unknown locations count as not allowed.
// Vercel sets x-vercel-ip-country itself, so visitors can't override it.

const CONSENT_COUNTRIES = new Set([
  // European Union
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  // EU territories with their own country codes
  'AX', 'GF', 'GP', 'MF', 'MQ', 'RE', 'YT',
  // Rest of the European Economic Area
  'IS', 'LI', 'NO',
  // UK, Crown Dependencies, Gibraltar and Switzerland
  'GB', 'GG', 'GI', 'IM', 'JE', 'CH'
]);

const isAllowed = (country) => /^[A-Z]{2}$/.test(country || '') && !CONSENT_COUNTRIES.has(country);

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // The answer depends on the visitor, so it must never be shared by a cache.
  res.setHeader('Cache-Control', 'private, no-store');
  res.statusCode = 200;
  res.end(JSON.stringify({ allowed: isAllowed(req.headers['x-vercel-ip-country']) }));
};
