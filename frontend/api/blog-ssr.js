// Server-rendered blog pages for the Vercel-hosted site (codebyced.com).
//
// codebyced.com is a static build of frontend/ on Vercel. Without this function
// every /blog/<slug> URL returned the same empty index.html, so crawlers
// (Googlebot, the AdSense crawler "Mediapartners-Google") saw no article text
// and the same title on every page. vercel.json rewrites /blog and /blog/:slug
// here; we fetch the post from the API on Render and put the article, a unique
// <title>, description, canonical, Open Graph and JSON-LD into the real
// index.html from the build. React then mounts over it as usual.
//
// Responses are cached at Vercel's edge (s-maxage + stale-while-revalidate) so
// a cold Render instance doesn't slow down visitors or crawlers.
//
// The Express server (backend/seo) does the same for the Render-hosted copy.

const fs = require('fs');
const path = require('path');

const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://codebyced.com').replace(/\/$/, '');
const API_URL = (process.env.SSR_API_URL || 'https://codebyced.onrender.com/api').replace(/\/$/, '');
const SITE_NAME = 'CodeByCed';
const AUTHOR = 'Cedrick Carter';
const DEFAULT_IMAGE = `${SITE_URL}/automation_header.png`;
const BLOG_TITLE = 'Blog | CodeByCed - AI, Automation & Development Guides';
const BLOG_DESCRIPTION = 'Guides and insights on business automation, API integration, AI tools, and web development by Cedrick Carter.';
const DEFAULT_DESCRIPTION = 'CodeByCed is the blog and portfolio of developer Cedrick Carter: practical guides on AI tools, no-code automation, and web development for creators and small businesses.';
const API_TIMEOUT_MS = 20000;

// Cache rendered pages at the edge for an hour; serve stale for a day while
// revalidating in the background.
const CACHE_OK = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
const CACHE_ERROR = 'public, max-age=0, s-maxage=60';

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

// JSON inside <script> must not be able to close the tag.
const safeJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

const stripTags = (html = '') => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

// Admin-authored HTML; remove active content before echoing it server-side.
const sanitizeForSsr = (html = '') => String(html)
  .replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
  .replace(/<\s*(script|iframe|object|embed)[^>]*\/?>/gi, '')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');

// Posts may be stored as HTML or as Markdown (the React page renders both).
// For Markdown, emit simple paragraphs/headings so the text is readable HTML.
const looksLikeHtml = (s) => /<\s*(p|div|h[1-6]|ul|ol|li|br|img|a|strong|em|blockquote|pre|table)\b/i.test(s);
const markdownToBasicHtml = (md = '') => String(md)
  .split(/\n{2,}/)
  .map((block) => block.trim())
  .filter(Boolean)
  .map((block) => {
    const h = block.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = Math.min(h[1].length + 1, 6); // page already has the <h1>
      return `<h${level}>${escapeHtml(h[2])}</h${level}>`;
    }
    if (/^([-*+]|\d+\.)\s+/m.test(block) && block.split('\n').every((l) => /^\s*([-*+]|\d+\.)\s+/.test(l))) {
      return `<ul>${block.split('\n').map((l) => `<li>${escapeHtml(l.replace(/^\s*([-*+]|\d+\.)\s+/, ''))}</li>`).join('')}</ul>`;
    }
    return `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`;
  })
  .join('\n');
const contentToHtml = (content = '') => (
  looksLikeHtml(content) ? sanitizeForSsr(content) : markdownToBasicHtml(content)
);

const absoluteUrl = (value) => {
  if (!value || typeof value !== 'string' || !value.trim()) return DEFAULT_IMAGE;
  const v = value.trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith('//')) return `https:${v}`;
  return `${SITE_URL}${v.startsWith('/') ? '' : '/'}${v}`;
};

const toIso = (d) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? undefined : t.toISOString();
};

const formatDate = (d) => {
  const t = new Date(d);
  return Number.isNaN(t.getTime())
    ? ''
    : t.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

const isObjectId = (s) => /^[a-f0-9]{24}$/i.test(s);

/* ---------- index.html template from the build ---------- */

let templateCache = null;
const TEMPLATE_CANDIDATES = [
  path.join(process.cwd(), 'build', 'index.html'), // project root = frontend/
  path.join(process.cwd(), 'frontend', 'build', 'index.html'), // project root = repo root
  path.join(__dirname, '..', 'build', 'index.html')
];

async function getTemplate(req) {
  if (templateCache) return templateCache;
  for (const file of TEMPLATE_CANDIDATES) {
    try {
      templateCache = fs.readFileSync(file, 'utf8');
      return templateCache;
    } catch (_) { /* try the next one */ }
  }
  // Fall back to the static index.html this deployment serves.
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (host) {
    try {
      const r = await fetch(`https://${host}/index.html`);
      if (r.ok) {
        templateCache = await r.text();
        return templateCache;
      }
    } catch (_) { /* fall through */ }
  }
  return null;
}

/* ---------- API ---------- */

async function api(pathname) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const r = await fetch(`${API_URL}${pathname}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'codebyced-vercel-ssr' }
    });
    if (r.status === 404) return { notFound: true };
    if (!r.ok) throw new Error(`API ${r.status}`);
    const body = await r.json();
    return { data: body && body.data };
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- HTML ---------- */

function buildHead({ title, description, canonical, image, type = 'website', jsonLd = [], noindex = false, extra = '' }) {
  // data-react-helmet lets react-helmet replace these tags on the client
  // instead of duplicating them.
  const h = 'data-react-helmet="true"';
  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta ${h} name="description" content="${escapeHtml(description)}" />`,
    noindex ? `<meta ${h} name="robots" content="noindex, nofollow" />` : '',
    canonical ? `<link ${h} rel="canonical" href="${escapeHtml(canonical)}" />` : '',
    `<meta ${h} property="og:site_name" content="${SITE_NAME}" />`,
    `<meta ${h} property="og:type" content="${type}" />`,
    `<meta ${h} property="og:title" content="${escapeHtml(title)}" />`,
    `<meta ${h} property="og:description" content="${escapeHtml(description)}" />`,
    canonical ? `<meta ${h} property="og:url" content="${escapeHtml(canonical)}" />` : '',
    `<meta ${h} property="og:image" content="${escapeHtml(image || DEFAULT_IMAGE)}" />`,
    `<meta ${h} name="twitter:card" content="summary_large_image" />`,
    `<meta ${h} name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta ${h} name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta ${h} name="twitter:image" content="${escapeHtml(image || DEFAULT_IMAGE)}" />`,
    ...jsonLd.map((obj) => `<script type="application/ld+json">${safeJson(obj)}</script>`),
    extra
  ].filter(Boolean).join('\n    ');
}

const FOOTER_LINKS = `
<footer>
  <a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms">Terms</a> · <a href="/disclaimer">Disclaimer</a>
</footer>`;

function renderPostBody(post, canonical) {
  const iso = toIso(post.date || post.createdAt);
  return `
<main>
  <article>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/blog">Blog</a></nav>
    <h1>${escapeHtml(post.title)}</h1>
    <p>By <a href="/about">${escapeHtml(post.author || AUTHOR)}</a>${iso ? ` · <time datetime="${iso}">${escapeHtml(formatDate(iso))}</time>` : ''}</p>
    ${post.coverImage ? `<img src="${escapeHtml(absoluteUrl(post.coverImage))}" alt="${escapeHtml(post.title)}" />` : ''}
    <div>${contentToHtml(post.content)}</div>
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

function fillTemplate(template, head, body) {
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace(/<div id="root"><\/div>/, `<div id="root">${body}${body ? FOOTER_LINKS : ''}</div>`);
}

function send(res, { status = 200, html, cache = CACHE_OK }) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.end(html);
}

function redirect(res, location) {
  res.statusCode = 301;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', CACHE_OK);
  res.end();
}

/* ---------- handlers ---------- */

async function renderPost(req, res, template, key) {
  if (!isObjectId(key) && key !== key.toLowerCase()) {
    return redirect(res, `/blog/${encodeURIComponent(key.toLowerCase())}`);
  }

  const { data: post, notFound } = await api(`/blog/${encodeURIComponent(key)}`);

  if (notFound || !post || post.published === false) {
    return send(res, {
      status: 404,
      cache: CACHE_ERROR,
      html: fillTemplate(template, buildHead({
        title: `Post not found | ${SITE_NAME}`,
        description: DEFAULT_DESCRIPTION,
        noindex: true
      }), '')
    });
  }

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
    html: fillTemplate(template, buildHead({
      title: `${post.title} | ${SITE_NAME}`,
      description,
      canonical,
      image,
      type: 'article',
      jsonLd,
      extra
    }), renderPostBody(post, canonical))
  });
}

async function renderIndex(req, res, template) {
  const { data } = await api('/blog?published=true&limit=100');
  const posts = (Array.isArray(data) ? data : []).filter((p) => p && p.slug && p.published !== false);
  return send(res, {
    html: fillTemplate(template, buildHead({
      title: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      canonical: `${SITE_URL}/blog`
    }), renderBlogIndexBody(posts))
  });
}

module.exports = async function handler(req, res) {
  const template = await getTemplate(req);
  if (!template) {
    res.statusCode = 500;
    res.setHeader('Cache-Control', 'no-store');
    return res.end('Frontend build not found.');
  }

  const url = new URL(req.url, 'http://localhost');
  const slug = (url.searchParams.get('slug') || '').trim();

  try {
    return slug ? await renderPost(req, res, template, slug) : await renderIndex(req, res, template);
  } catch (err) {
    // API down or slow: serve the normal client-side page rather than an
    // error, and keep it out of the edge cache for long.
    console.error('blog SSR failed:', err && err.message);
    return send(res, { html: template, cache: CACHE_ERROR });
  }
};

// Exposed for local tests.
module.exports.fillTemplate = fillTemplate;
