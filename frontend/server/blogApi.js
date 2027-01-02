// Reads blog posts from the API on Render. Used by api/blog-ssr.js and scripts/prerender.js.

const API_URL = (process.env.SSR_API_URL || 'https://codebyced.onrender.com/api').replace(/\/$/, '');
const RETRY_DELAY_MS = 1500;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Returns the response's `data`, or null if the API says the item doesn't exist.
// Anything else (network error, timeout, 5xx, unexpected body) throws.
async function request(pathname, timeoutMs) {
  const r = await fetch(`${API_URL}${pathname}`, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: 'application/json', 'User-Agent': 'codebyced-vercel-ssr' }
  });
  // Render's own proxy can answer 404 while the service is down, so only trust a
  // 404 that carries the API's JSON body.
  const body = await r.json().catch((err) => {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw err;
    return null;
  });
  if (r.status === 404 && body && body.success === false) return null;
  if (!r.ok) throw new Error(`API ${r.status}`);
  if (!body || !body.data) throw new Error('Unexpected API response');
  return body.data;
}

// Keeps trying until the time budget runs out.
async function withRetries(pathname, budgetMs) {
  const deadline = Date.now() + budgetMs;
  for (;;) {
    try {
      return await request(pathname, Math.max(deadline - Date.now(), 1));
    } catch (err) {
      if (Date.now() + RETRY_DELAY_MS >= deadline) throw err;
      await sleep(RETRY_DELAY_MS);
    }
  }
}

const fetchPost = (key, budgetMs) => withRetries(`/blog/${encodeURIComponent(key)}`, budgetMs);

async function fetchPosts(limit, budgetMs) {
  const posts = await withRetries(`/blog?published=true&limit=${limit}`, budgetMs);
  if (!Array.isArray(posts)) throw new Error('Unexpected API response');
  return posts;
}

const isPublic = (post) => post.published !== false;

// Only the fields the pages need.
const toSummary = ({ _id, slug, title, excerpt, date, updatedAt, tags, coverImage }) => ({
  _id, slug, title, excerpt, date, updatedAt, tags, coverImage, published: true
});
const toPost = (post) => ({
  ...toSummary(post), author: post.author, content: post.content, cedsTake: post.cedsTake, createdAt: post.createdAt
});

module.exports = { fetchPost, fetchPosts, isPublic, toSummary, toPost };
