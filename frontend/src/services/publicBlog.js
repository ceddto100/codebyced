import { getApiUrl } from '../utils/api';

// Loads published posts for visitors.
//
// Order: data embedded in the page by api/blog-ssr.js (no request at all), then the
// same function's cached JSON, then the API on Render. The last one may be asleep,
// so it is tried more than once.

const RETRY_DELAYS_MS = [2000, 5000];
const TIMEOUT_MS = 30000;

// Only thrown when the server really answered "404, no such post". Every other
// failure is temporary, and must not be shown (or marked noindex) as a missing post.
export class PostNotFoundError extends Error {
  constructor() {
    super('Blog post not found');
    this.name = 'PostNotFoundError';
  }
}

// Admins skip the cached copies, so they see edits and drafts immediately.
const isAdmin = () => !!localStorage.getItem('admin_token');
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const readEmbedded = (id) => {
  if (isAdmin()) return null;
  try {
    return JSON.parse(document.getElementById(id).textContent);
  } catch (_) {
    return null;
  }
};

export const getEmbeddedPost = (key) => {
  const post = readEmbedded('blog-post-data');
  return post && (post.slug === key || post._id === key) ? post : null;
};

export const getEmbeddedPosts = () => readEmbedded('blog-index-data');

const request = async (url, headers) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    // Proxies can also answer 404 while the server is down; trust only our own JSON.
    const body = await res.json().catch(() => null);
    return { status: res.status, ok: res.ok, body };
  } finally {
    clearTimeout(timer);
  }
};

// The API only returns drafts to a logged-in admin. An expired login must not break
// the public page, so fall back to what every visitor sees.
const requestLive = async (url) => {
  if (isAdmin()) {
    const res = await request(url, { Authorization: `Bearer ${localStorage.getItem('admin_token')}` });
    if (res.status !== 401) return res;
  }
  return request(url);
};

const load = async (cachedUrl, apiUrl, onRetry) => {
  const attempts = isAdmin() ? [] : [async () => {
    const { ok, status, body } = await request(cachedUrl);
    if (status === 404 && body?.notFound === true) throw new PostNotFoundError();
    if (!ok || !body?.data) throw new Error(`Cached copy unavailable (${status})`);
    return body.data;
  }];
  const live = async () => {
    const { ok, status, body } = await requestLive(apiUrl);
    if (status === 404 && body?.success === false) throw new PostNotFoundError();
    if (!ok || !body?.data) throw new Error(`API error: ${status}`);
    // Drafts are private; the cached endpoint answers 404 for them too.
    if (body.data.published === false && !isAdmin()) throw new PostNotFoundError();
    return body.data;
  };
  attempts.push(live, ...RETRY_DELAYS_MS.map((ms) => async () => {
    await wait(ms);
    return live();
  }));

  let lastError;
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (err) {
      if (err instanceof PostNotFoundError) throw err;
      lastError = err;
      onRetry?.();
    }
  }
  throw lastError;
};

export const loadPost = (key, onRetry) => load(
  `/api/blog-ssr?format=json&slug=${encodeURIComponent(key)}`,
  `${getApiUrl('/blog')}/${encodeURIComponent(key)}`,
  onRetry
);

export const loadPosts = (onRetry) => load(
  '/api/blog-ssr?format=json',
  `${getApiUrl('/blog')}?published=true&page=1&limit=100`,
  onRetry
);
