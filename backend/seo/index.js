// Server-side SEO for the React single-page app.
//
// React renders pages in the browser, so without this every URL would return
// the same empty index.html with the same title and a 200 status. Crawlers
// (Googlebot and the AdSense crawler "Mediapartners-Google") would see thin or
// duplicate pages, which is a common reason AdSense applications are rejected.
//
// This module:
//   * injects a unique <title>, description, canonical, Open Graph and JSON-LD per URL
//   * pre-renders blog posts and the blog index as real HTML inside #root
//     (React replaces it as soon as it loads)
//   * 301-redirects old /blog/<mongo-id> URLs to /blog/<readable-slug>
//   * returns real 404 status codes for unknown URLs
//   * serves a live sitemap.xml and ads.txt (createSeoFilesRouter)
const fs = require('fs');
const path = require('path');
const express = require('express');
const Blog = require('../models/Blog');
const { isObjectId } = require('../utils/slugify');
const { pages, redirects, DEFAULT_DESCRIPTION } = require('./pages');

const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://codebyced.com').replace(/\/$/, '');
const SITE_HOST = new URL(SITE_URL).host;
const SITE_NAME = 'CodeByCed';
const AUTHOR = 'Cedrick Carter';
const DEFAULT_IMAGE = `${SITE_URL}/automation_header.png`;

// Must match frontend/public/ads.txt and the meta tag in frontend/public/index.html.
const ADSENSE_PUBLISHER_ID = 'pub-2813236756414009';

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

// Plain text: blank lines separate paragraphs, single line breaks are kept.
const renderTake = (take) => {
  const paragraphs = String(take || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!paragraphs.length) return '';
  return `<aside aria-label="Ced&#39;s Take"><h2>Ced&#39;s Take</h2>${paragraphs
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br />')}</p>`).join('')}</aside>`;
};

// Puts Ced's Take right after the intro (the first paragraph with text), like
// frontend/src/components/PostContent.jsx does in the browser.
const insertTake = (html, take) => {
  const box = renderTake(take);
  if (!box) return html;
  for (const match of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    if (stripTags(match[1])) {
      const end = match.index + match[0].length;
      return `${html.slice(0, end)}${box}${html.slice(end)}`;
    }
  }
  return `${box}${html}`;
};

const absoluteUrl = (value) => {
  if (!value || typeof value !== 'string' || !value.trim()) return DEFAULT_IMAGE;
  const v = value.trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith('//')) return `https:${v}`;
  return `${SITE_URL}${v.startsWith('/') ? '' : '/'}${v}`;
};

const formatDate = (d) => {
  try {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return '';
  }
};

const isAdminPath = (p) => p === '/admin' || p.startsWith('/admin/');

function buildHead({ title, description, canonical, image, type = 'website', jsonLd = [], noindex = false, robots = '', extra = '' }) {
  // data-react-helmet lets react-helmet replace these tags on the client
  // instead of duplicating them.
  const h = 'data-react-helmet="true"';
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta ${h} name="description" content="${escapeHtml(description)}" />`,
    noindex ? `<meta ${h} name="robots" content="noindex, nofollow" />` : '',
    !noindex && robots ? `<meta ${h} name="robots" content="${escapeHtml(robots)}" />` : '',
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
  ];
  return tags.filter(Boolean).join('\n    ');
}

function adsenseHead() {
  return [
    `<meta name="google-adsense-account" content="ca-${ADSENSE_PUBLISHER_ID}" />`,
    `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${ADSENSE_PUBLISHER_ID}" crossorigin="anonymous"></script>`
  ].join('\n    ');
}

const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { '@type': 'Person', name: AUTHOR, url: `${SITE_URL}/about` }
};

function renderPostBody(post) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  return `
<main>
  <article>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/blog">Blog</a></nav>
    <h1>${escapeHtml(post.title)}</h1>
    <p>By <a href="/about">${escapeHtml(post.author || AUTHOR)}</a> · <time datetime="${new Date(post.date).toISOString()}">${escapeHtml(formatDate(post.date))}</time></p>
    ${post.coverImage ? `<img src="${escapeHtml(absoluteUrl(post.coverImage))}" alt="${escapeHtml(post.title)}" />` : ''}
    <div>${insertTake(sanitizeForSsr(post.content), post.cedsTake)}</div>
    ${post.tags && post.tags.length ? `<p>Tags: ${post.tags.map(escapeHtml).join(', ')}</p>` : ''}
    <p><a href="${escapeHtml(url)}">Permalink</a></p>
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

const FOOTER_LINKS = `
<footer>
  <a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms">Terms</a> · <a href="/disclaimer">Disclaimer</a>
</footer>`;

// sitemap.xml and ads.txt. Mounted in backend/app.js so they work wherever the
// API runs; codebyced.com (Vercel) proxies these paths here via frontend/vercel.json.
function createSeoFilesRouter() {
  const seoFiles = express.Router();

  /* ---------- ads.txt ---------- */
  seoFiles.get('/ads.txt', (_req, res) => {
    return res
      .type('text/plain')
      .send(`google.com, ${ADSENSE_PUBLISHER_ID}, DIRECT, f08c47fec0942fa0\n`);
  });

  /* ---------- sitemap.xml (always up to date with published posts) ---------- */
  seoFiles.get('/sitemap.xml', async (_req, res) => {
    let posts = [];
    try {
      posts = await Blog.find({ published: true, slug: { $exists: true, $ne: '' } })
        .select('slug updatedAt date')
        .sort({ date: -1 })
        .lean();
    } catch (err) {
      console.error('sitemap: could not load posts', err.message);
    }

    const urls = [
      ...Object.entries(pages).filter(([, meta]) => meta.sitemap !== false).map(([p, meta]) => ({
        loc: `${SITE_URL}${p === '/' ? '/' : p}`,
        changefreq: meta.changefreq,
        priority: meta.priority
      })),
      ...posts.map((p) => ({
        loc: `${SITE_URL}/blog/${p.slug}`,
        lastmod: new Date(p.updatedAt || p.date).toISOString(),
        changefreq: 'monthly',
        priority: 0.8
      }))
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `
    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${Number(u.priority).toFixed(1)}</priority>
  </url>`).join('\n')}
</urlset>`;
    res.set('Cache-Control', 'public, max-age=3600');
    return res.type('application/xml').send(xml);
  });

  return seoFiles;
}

function createSeoMiddleware({ buildDir }) {
  const router = express.Router();
  const indexPath = path.join(buildDir, 'index.html');
  let templateCache = null;

  const getTemplate = () => {
    if (templateCache && process.env.NODE_ENV === 'production') return templateCache;
    templateCache = fs.readFileSync(indexPath, 'utf8');
    return templateCache;
  };

  const sendPage = (res, { status = 200, head, body = '', ads = status === 200 }) => {
    let html;
    try {
      html = getTemplate();
    } catch (err) {
      return res.status(500).send('Frontend build not found. Run `npm run build`.');
    }
    html = html
      // index.html ships the AdSense tag for the Vercel-hosted site; drop it
      // here so adsenseHead() decides per page (no ads on admin/404 pages).
      .replace(/<script[^>]*adsbygoogle\.js[^>]*><\/script>/gi, '')
      .replace(/<meta\s+name="google-adsense-account"[^>]*>/gi, '')
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+name="description"[^>]*>/i, '')
      .replace('</head>', `    ${head}\n    ${ads ? adsenseHead() : ''}\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root">${body}${body ? FOOTER_LINKS : ''}</div>`);
    res.status(status);
    res.set('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  };

  /* ---------- Canonical host: www -> apex (301) ---------- */
  router.use((req, res, next) => {
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    if (host === `www.${SITE_HOST}`) {
      return res.redirect(301, `${SITE_URL}${req.originalUrl}`);
    }
    return next();
  });

  /* ---------- Blog post: /blog/:slug ---------- */
  router.get('/blog/:key', async (req, res, next) => {
    const { key } = req.params;
    try {
      let post;
      if (isObjectId(key)) {
        post = await Blog.findById(key).lean();
        if (post && post.slug && post.published !== false) {
          // Old numeric-looking URL -> permanent redirect to the readable one
          return res.redirect(301, `/blog/${post.slug}`);
        }
      } else {
        const lower = key.toLowerCase();
        if (lower !== key) return res.redirect(301, `/blog/${lower}`);
        post = await Blog.findOne({ slug: key }).lean();
      }

      if (!post || post.published === false) {
        return sendPage(res, {
          status: 404,
          head: buildHead({
            title: `Post not found | ${SITE_NAME}`,
            description: DEFAULT_DESCRIPTION,
            noindex: true
          })
        });
      }

      const canonical = `${SITE_URL}/blog/${post.slug || post._id}`;
      const description = (post.excerpt || stripTags(post.content).slice(0, 160)).trim();
      const image = absoluteUrl(post.coverImage);
      const published = new Date(post.date || post.createdAt).toISOString();
      const modified = new Date(post.updatedAt || post.date).toISOString();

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
        `<meta data-react-helmet="true" property="article:published_time" content="${published}" />`,
        `<meta data-react-helmet="true" property="article:modified_time" content="${modified}" />`,
        `<meta data-react-helmet="true" name="author" content="${escapeHtml(post.author || AUTHOR)}" />`
      ].join('\n    ');

      return sendPage(res, {
        head: buildHead({
          title: `${post.title} | ${SITE_NAME}`,
          description,
          canonical,
          image,
          type: 'article',
          jsonLd,
          extra
        }),
        body: renderPostBody(post)
      });
    } catch (err) {
      return next(err);
    }
  });

  /* ---------- Everything else rendered by React ---------- */
  router.get('*', async (req, res, next) => {
    // Let static files (js, css, images...) fall through to express.static
    if (path.extname(req.path)) return next();

    const p = req.path.length > 1 ? req.path.replace(/\/+$/, '') : '/';
    if (p !== req.path) return res.redirect(301, p + (req.url.slice(req.path.length) || ''));

    if (redirects[p]) return res.redirect(301, redirects[p]);

    if (isAdminPath(p)) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
      return sendPage(res, {
        ads: false,
        head: buildHead({ title: `Admin | ${SITE_NAME}`, description: DEFAULT_DESCRIPTION, noindex: true })
      });
    }

    const meta = pages[p];
    if (!meta) {
      return sendPage(res, {
        status: 404,
        head: buildHead({ title: `Page not found | ${SITE_NAME}`, description: DEFAULT_DESCRIPTION, noindex: true })
      });
    }

    const canonical = `${SITE_URL}${p === '/' ? '/' : p}`;
    let body = '';
    const jsonLd = p === '/' ? [organizationLd] : [];

    if (p === '/blog') {
      try {
        const posts = await Blog.find({ published: true })
          .select('title slug excerpt date')
          .sort({ date: -1 })
          .limit(100)
          .lean();
        body = renderBlogIndexBody(posts.filter((x) => x.slug));
      } catch (err) {
        console.error('blog index SSR failed', err.message);
      }
    }

    return sendPage(res, {
      head: buildHead({
        title: meta.title,
        description: meta.description,
        canonical,
        jsonLd,
        robots: meta.robots,
        image: meta.image ? absoluteUrl(meta.image) : undefined
      }),
      body
    });
  });

  return router;
}

module.exports = { createSeoMiddleware, createSeoFilesRouter };
