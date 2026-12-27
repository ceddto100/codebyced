// Asks Vercel to rebuild codebyced.com when a public blog post changes, so the
// build's saved copy of the posts (frontend/scripts/prerender.js) stays current and
// visitors don't depend on this server being awake.
//
// Needs VERCEL_DEPLOY_HOOK_URL (Vercel > project > Settings > Git > Deploy Hooks).
// Treat it as a secret: anyone who has it can start deploys. Does nothing without it.

const HOOK_PREFIX = 'https://api.vercel.com/v1/integrations/deploy/';
const QUIET_MS = 60 * 1000; // several edits in a row become one deploy
const TIMEOUT_MS = 15 * 1000;
const RETRY_MS = 5 * 1000;

let timer = null;

async function deploy(url, retries = 1) {
  try {
    const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    console.log('Site deploy requested');
  } catch (err) {
    // Never log the URL.
    console.error(`Site deploy request failed (${err.name === 'Error' ? err.message : err.name})`);
    if (retries > 0) setTimeout(() => deploy(url, retries - 1), RETRY_MS);
  }
}

function requestSiteDeploy() {
  const url = (process.env.VERCEL_DEPLOY_HOOK_URL || '').trim();
  if (!url) return;
  if (!url.startsWith(HOOK_PREFIX)) {
    console.error('VERCEL_DEPLOY_HOOK_URL is not a Vercel deploy hook; skipping deploy');
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => deploy(url), QUIET_MS);
}

module.exports = { requestSiteDeploy, QUIET_MS };
