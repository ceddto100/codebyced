// Turns a blog title into a readable, URL-safe slug.
// "How I Built an AI Agent (in 2026)!" -> "how-i-built-an-ai-agent-in-2026"
const slugify = (value = '') => String(value)
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '') // strip accents
  .toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/['’]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 80)
  .replace(/-+$/g, '');

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;
const isObjectId = (value) => OBJECT_ID_RE.test(String(value || ''));

module.exports = { slugify, isObjectId };
