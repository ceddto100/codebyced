// HTML helpers shared by api/blog-ssr.js and scripts/prerender.js.

const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://codebyced.com').replace(/\/$/, '');
const SITE_NAME = 'CodeByCed';
const AUTHOR = 'Cedrick Carter';
const DEFAULT_IMAGE = `${SITE_URL}/automation_header.png`;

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

// Replacements are functions so that "$" in post text is never read as a pattern.
function fillTemplate(template, head, body = '') {
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace('</head>', () => `    ${head}\n  </head>`)
    .replace(/<div id="root"><\/div>/, () => `<div id="root">${body}${body ? FOOTER_LINKS : ''}</div>`);
}

module.exports = {
  SITE_URL,
  SITE_NAME,
  AUTHOR,
  escapeHtml,
  safeJson,
  stripTags,
  contentToHtml,
  insertTake,
  absoluteUrl,
  toIso,
  formatDate,
  buildHead,
  fillTemplate
};
