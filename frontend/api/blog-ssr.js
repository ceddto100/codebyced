// Server-rendered blog pages for the Vercel-hosted site (codebyced.com).
//
// vercel.json rewrites /blog and /blog/:slug here. The article, a unique <title>,
// description, canonical, Open Graph and JSON-LD go into the real index.html from
// the build. The post itself is embedded as JSON too, so React shows it straight
// away instead of fetching it again. In-app links use the same function with
// ?format=json (see src/services/blogService.js).
//
// The API runs on Render, which may be asleep. Visitors don't wait for it:
//   1. Vercel's edge serves cached copies and refreshes them in the background.
//   2. If a copy isn't cached and the API is slow or down, the snapshot saved at
//      build time (scripts/prerender.js) is served.
//   3. Only a post published since the last deploy has to wait for the API. If that
//      fails, the answer is a 503 that asks for a retry. It is never a "not found".
//
// The Express server (backend/seo) does the same for the Render-hosted copy.

const fs = require('fs');
const path = require('path');
const {
  SITE_URL, SITE_NAME, AUTHOR, escapeHtml, safeJson, stripTags, contentToHtml, insertTake,
  absoluteUrl, toIso, formatDate, buildHead, fillTemplate
} = require('../server/html');
const { fetchPost, fetchPosts, toSummary, toPost, isPublic } = require('../server/blogApi');

const BLOG_TITLE = 'Blog | CodeByCed - AI, Automation & Development Guides';
const BLOG_DESCRIPTION = 'Guides and insights on business automation, API integration, AI tools, and web development by Cedrick Carter.';
const DEFAULT_DESCRIPTION = 'CodeByCed is the blog and portfolio of developer Cedrick Carter: practical guides on AI tools, no-code automation, and web development for creators and small businesses.';
const INDEX_LIMIT = 100;

// How long to wait for the API (the function itself may run for 30s, see vercel.json).
const WAIT_WITH_SNAPSHOT_MS = 4000;
const WAIT_WITHOUT_SNAPSHOT_MS = 24000;

// Fresh for an hour, then served stale for up to a week while refreshing in the background.
const CACHE_OK = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=604800';
// The snapshot may be out of date, so look for a live copy again soon.
const CACHE_SNAPSHOT = 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400';
const CACHE_NOT_FOUND = 'public, max-age=0, s-maxage=60';

const isObjectId = (s) => /^[a-f0-9]{24}$/i.test(s);

/* ---------- files from the build ---------- */

const BUILD_DIRS = [
  path.join(process.cwd(), 'build'), // project root = frontend/
  path.join(process.cwd(), 'frontend', 'build'), // project root = repo root
  path.join(__dirname, '..', 'build')
];

async function readBuildFile(req, name) {
  for (const dir of BUILD_DIRS) {
    try {
      return fs.readFileSync(path.join(dir, name), 'utf8');
    } catch (_) { /* try the next one */ }
  }
  // Fall back to the static copy this deployment serves.
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host) return null;
  try {
    const r = await fetch(`https://${host}/${name}`, { signal: AbortSignal.timeout(3000) });
    return r.ok ? await r.text() : null;
  } catch (_) {
    return null;
  }
}

let templateCache = null;
async function getTemplate(req) {
  if (!templateCache) templateCache = await readBuildFile(req, 'index.html');
  return templateCache;
}

async function readSnapshot(req, name) {
  try {
    // Missing files can come back as index.html, which isn't JSON.
    return JSON.parse(await readBuildFile(req, `blog-data/${name}.json`));
  } catch (_) {
    return null;
  }
}

async function readPostSnapshot(req, key) {
  let slug = key;
  if (isObjectId(key)) {
    const index = await readSnapshot(req, 'index');
    const match = Array.isArray(index) && index.find((p) => p._id === key.toLowerCase());
    if (!match) return null;
    slug = match.slug;
  }
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const post = await readSnapshot(req, `posts/${slug}`);
  return post && post.slug === slug ? post : null;
}

/* ---------- data: live, else snapshot ---------- */

async function liveOrSnapshot(load, snapshot) {
  try {
    const value = await load(snapshot ? WAIT_WITH_SNAPSHOT_MS : WAIT_WITHOUT_SNAPSHOT_MS);
    return { value, cache: CACHE_OK };
  } catch (err) {
    console.error('blog API unavailable:', err && err.message);
    if (!snapshot) throw err;
    return { value: snapshot, cache: CACHE_SNAPSHOT };
  }
}

/* ---------- HTML ---------- */

const dataScript = (id, data) => `<script type="application/json" id="${id}">${safeJson(data)}</script>`;

function renderPostBody(post, canonical) {
  const iso = toIso(post.date || post.createdAt);
  return `
<main>
  <article>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/blog">Blog</a></nav>
    <h1>${escapeHtml(post.title)}</h1>
    <p>By <a href="/about">${escapeHtml(post.author || AUTHOR)}</a>${iso ? ` · <time datetime="${iso}">${escapeHtml(formatDate(iso))}</time>` : ''}</p>
    ${post.coverImage ? `<img src="${escapeHtml(absoluteUrl(post.coverImage))}" alt="${escapeHtml(post.title)}" />` : ''}
    <div>${insertTake(contentToHtml(post.content), post.cedsTake)}</div>
    ${post.tags && post.tags.length ? `<p>Tags: ${post.tags.map(escapeHtml).join(', ')}</p>` : ''}
    <p><a href="${escapeHtml(canonical)}">Permalink</a></p>
  </article>
</main>`;
}

function renderBlogIndexBody(posts) {
  return `
<main>
  <h1>CodeByCed Blog</h1>
  <p>Guides and insights on business automation, API integration, AI tools, and web development.</p>
  <ul>
    ${posts.map((p) => `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a> — ${escapeHtml(p.excerpt || '')}</li>`).join('\n    ')}
  </ul>
</main>`;
}

/* ---------- responses ---------- */

function send(res, { status = 200, type = 'text/html', body, cache }) {
  res.statusCode = status;
  res.setHeader('Content-Type', `${type}; charset=utf-8`);
  res.setHeader('Cache-Control', cache);
  res.end(body);
}

const sendJson = (res, status, data, cache) => send(res, {
  status, type: 'application/json', body: JSON.stringify(data), cache
});

function redirect(res, location) {
  res.statusCode = 301;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', CACHE_OK);
  res.end();
}

/* ---------- handlers ---------- */

async function renderPost(req, res, { key, json, template }) {
  if (!json && !isObjectId(key) && key !== key.toLowerCase()) {
    return redirect(res, `/blog/${encodeURIComponent(key.toLowerCase())}`);
  }

  const id = key.toLowerCase();
  const snapshot = await readPostSnapshot(req, id);
  const { value, cache } = await liveOrSnapshot((ms) => fetchPost(id, ms), snapshot);

  // null = the API itself said 404. Drafts aren't public, so they count as missing.
  if (!value || !isPublic(value)) {
    if (json) return sendJson(res, 404, { success: false, notFound: true }, CACHE_NOT_FOUND);
    return send(res, {
      status: 404,
      cache: CACHE_NOT_FOUND,
      body: fillTemplate(template, buildHead({
        title: `Post not found | ${SITE_NAME}`,
        description: DEFAULT_DESCRIPTION,
        noindex: true
      }))
    });
  }

  const post = toPost(value);
  if (json) return sendJson(res, 200, { success: true, data: post }, cache);

  // Old /blog/<mongo-id> URL -> permanent redirect to the readable one
  if (isObjectId(key) && post.slug) return redirect(res, `/blog/${post.slug}`);

  const canonical = `${SITE_URL}/blog/${post.slug || post._id}`;
  const description = (post.excerpt || stripTags(post.content).slice(0, 160)).trim();
  const image = absoluteUrl(post.coverImage);
  const published = toIso(post.date || post.createdAt);
  const modified = toIso(post.updatedAt || post.date) || published;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      image,
      datePublished: published,
      dateModified: modified,
      author: { '@type': 'Person', name: post.author || AUTHOR, url: `${SITE_URL}/about` },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      mainEntityOfPage: canonical,
      keywords: (post.tags || []).join(', ')
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonical }
      ]
    }
  ];

  const extra = [
    published ? `<meta data-react-helmet="true" property="article:published_time" content="${published}" />` : '',
    modified ? `<meta data-react-helmet="true" property="article:modified_time" content="${modified}" />` : '',
    `<meta data-react-helmet="true" name="author" content="${escapeHtml(post.author || AUTHOR)}" />`
  ].filter(Boolean).join('\n    ');

  return send(res, {
    cache,
    body: fillTemplate(template, buildHead({
      title: `${post.title} | ${SITE_NAME}`,
      description,
      canonical,
      image,
      type: 'article',
      jsonLd,
      extra: `${extra}\n    ${dataScript('blog-post-data', post)}`
    }), renderPostBody(post, canonical))
  });
}

async function renderIndex(req, res, { json, template }) {
  const snapshot = await readSnapshot(req, 'index');
  const { value, cache } = await liveOrSnapshot(
    (ms) => fetchPosts(INDEX_LIMIT, ms),
    Array.isArray(snapshot) && snapshot.length ? snapshot : null
  );
  const posts = value.filter((p) => p.slug && isPublic(p)).slice(0, INDEX_LIMIT).map(toSummary);
  if (json) return sendJson(res, 200, { success: true, data: posts }, cache);
  return send(res, {
    cache,
    body: fillTemplate(template, buildHead({
      title: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      canonical: `${SITE_URL}/blog`,
      extra: dataScript('blog-index-data', posts)
    }), renderBlogIndexBody(posts))
  });
}

// Temporary failure: a 503 tells crawlers to come back later. No noindex here.
function sendUnavailable(res, { json, template }) {
  res.setHeader('Retry-After', '60');
  if (json) return sendJson(res, 503, { success: false }, 'no-store');
  return send(res, {
    status: 503,
    cache: 'no-store',
    body: fillTemplate(template, buildHead({
      title: BLOG_TITLE,
      description: BLOG_DESCRIPTION
    }), '\n<main>\n  <p>This page is taking longer than usual to load. Please try again in a minute.</p>\n</main>')
  });
}

module.exports = async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const key = (url.searchParams.get('slug') || '').trim();
  const json = url.searchParams.get('format') === 'json';

  const template = json ? null : await getTemplate(req);
  if (!json && !template) {
    res.statusCode = 500;
    res.setHeader('Cache-Control', 'no-store');
    return res.end('Frontend build not found.');
  }

  const context = { key, json, template };
  try {
    return key ? await renderPost(req, res, context) : await renderIndex(req, res, context);
  } catch (err) {
    console.error('blog SSR failed:', err && err.message);
    return sendUnavailable(res, context);
  }
};
