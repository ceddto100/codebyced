const crypto = require('crypto');

// Lets one trusted automation (the daily blog Make scenario) create blog posts
// without an admin login. It can only create posts, only as drafts, and only
// when BLOG_AUTOMATION_KEY is set on the server (at least 32 characters).
const HEADER = 'x-automation-key';
const MIN_KEY_LENGTH = 32;
const ALLOWED_FIELDS = ['title', 'slug', 'excerpt', 'content', 'tags', 'coverImage'];

const keysMatch = (given, expected) => {
  const a = Buffer.from(String(given));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const isBlogCreate = (req) => {
  const path = req.originalUrl.split('?')[0].replace(/\/+$/, '');
  return req.method === 'POST' && path === '/api/blog';
};

// Returns true (and marks the request) when it carries a valid automation key
// for creating a blog post. Any other request goes on to the normal admin check.
const isBlogAutomationRequest = (req) => {
  const expected = process.env.BLOG_AUTOMATION_KEY;
  const given = req.get(HEADER);
  if (!expected || expected.length < MIN_KEY_LENGTH || !given) return false;
  if (!isBlogCreate(req) || !keysMatch(given, expected)) return false;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const draft = {};
  ALLOWED_FIELDS.forEach((field) => {
    if (body[field] !== undefined) draft[field] = body[field];
  });
  if (typeof draft.tags === 'string') {
    draft.tags = draft.tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
  draft.published = false;
  req.body = draft;
  req.blogAutomation = true;
  return true;
};

module.exports = { isBlogAutomationRequest, HEADER };
