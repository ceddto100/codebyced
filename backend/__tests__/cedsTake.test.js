// The whole draft -> Ced's Take -> publish flow, on the real app, against an in-memory
// store. No database is involved, so nothing can ever go live from here.
const request = require('supertest');

jest.mock('mongoose', () => {
  const actual = jest.requireActual('mongoose');
  actual.connect = jest.fn(() => new Promise(() => {}));
  return actual;
});

// Packages missing from the committed node_modules are stubbed; these tests don't use them.
jest.mock('multer', () => { const m = () => ({ single: () => (_q, _s, n) => n() }); m.memoryStorage = () => ({}); return m; }, { virtual: true });
jest.mock('cloudinary', () => ({ v2: { config: jest.fn(), uploader: {} } }), { virtual: true });
jest.mock('joi', () => ({}), { virtual: true });
jest.mock('stripe', () => jest.fn(), { virtual: true });
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
  verify: jest.fn((token) => {
    if (token !== 'admin-token') throw new Error('invalid token');
    return { username: 'admin', role: 'admin' };
  }),
}), { virtual: true });
jest.mock('bcrypt', () => ({ compare: jest.fn() }), { virtual: true });

// Runs queries against `mockStore`, after Mongoose has cast them for the real schema.
const mockStore = [];
const mockMatches = (doc, cond) => Object.entries(cond).every(([key, want]) => {
  const value = key === '_id' ? String(doc._id) : doc[key];
  if (want && typeof want === 'object' && !(want.constructor.name === 'ObjectId')) {
    return Object.entries(want).every(([op, arg]) => {
      if (op === '$ne') return value !== arg;
      if (op === '$in') return arg.some((a) => a === value || (a === null && value === undefined));
      if (op === '$exists') return (value !== undefined) === arg;
      throw new Error(`unsupported operator ${op}`);
    });
  }
  return value === (key === '_id' ? String(want) : want);
});
jest.mock('../models/Blog', () => {
  const Blog = jest.requireActual('../models/Blog');
  const run = (q) => {
    q._castConditions();
    if (q.error()) throw q.error();
    const hits = mockStore.filter((d) => mockMatches(d, q.getFilter()));
    const out = q._mongooseOptions.lean ? hits.map((d) => ({ ...d })) : hits.map((d) => Blog.hydrate({ ...d }));
    if (q.op === 'countDocuments') return hits.length;
    if (q.op === 'findOne') return out[0] || null;
    if (q.op === 'findOneAndUpdate') {
      if (!hits[0]) return null;
      const update = q.getUpdate();
      Object.assign(hits[0], update, update.$set);
      delete hits[0].$set;
      delete hits[0].$setOnInsert;
      return Blog.hydrate({ ...hits[0] });
    }
    return out;
  };
  Blog.Query.prototype.exec = async function exec() { return run(this); };
  Blog.exists = async (cond) => mockStore.some((d) => mockMatches(d, cond));
  Blog.create = async (body) => {
    const doc = new Blog(body);
    await doc.validate();
    mockStore.push({ ...doc.toObject(), updatedAt: new Date() });
    return doc;
  };
  return Blog;
});
jest.mock('../services/siteDeploy', () => ({ requestSiteDeploy: jest.fn() }));

const KEY = 'k'.repeat(40);
process.env.BLOG_AUTOMATION_KEY = KEY;
process.env.JWT_SECRET = 'test-secret';

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const api = require('../app');
const { createSeoMiddleware } = require('../seo');
const { requestSiteDeploy } = require('../services/siteDeploy');

const buildDir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
fs.writeFileSync(path.join(buildDir, 'index.html'), '<html><head></head><body><div id="root"></div></body></html>');
afterAll(() => fs.rmSync(buildDir, { recursive: true }));
// Same order as server.js
const app = express();
app.use('/', api);
app.use(createSeoMiddleware({ buildDir }));

const LEGACY_ID = 'a'.repeat(24);
const OLDEST_ID = 'b'.repeat(24);
const admin = (req) => req.set('Authorization', 'Bearer admin-token');
const post = {
  title: 'Flow test', slug: 'flow-test', excerpt: 'Short', content: '<p>Intro.</p><p>Body.</p>',
};
const sendFromMake = (extra) => request(app).post('/api/blog').set('X-Automation-Key', KEY).send({ ...post, ...extra });
const edit = (id, body) => admin(request(app).put(`/api/blog/${id}`)).send(body);

beforeEach(() => {
  requestSiteDeploy.mockClear();
  const base = { excerpt: 'x', content: '<p>Old</p>', date: new Date('2026-01-01') };
  mockStore.length = 0;
  mockStore.push(
    { _id: LEGACY_ID, title: 'Legacy', slug: 'legacy', published: true, ...base },
    { _id: OLDEST_ID, title: 'Oldest', slug: 'oldest', ...base } // from before `published` existed
  );
});

// Every public way to find or open a post.
const publicView = async (id) => {
  const get = (url) => request(app).get(url);
  const lists = await Promise.all([
    '/api/blog', '/api/blog?published=true', '/api/blog?published=false', '/api/blog?needsTake=true', '/sitemap.xml', '/blog',
  ].map(get));
  const pages = await Promise.all([
    '/api/blog/flow-test', `/api/blog/${id}`, '/share/blog/flow-test', `/share/blog/${id}`, '/blog/flow-test', `/blog/${id}`,
  ].map(get));
  return { listed: lists.map((r) => /flow-test/.test(r.text)), statuses: pages.map((r) => r.status) };
};

test('automation post: hidden draft, blocked without a take, public once published', async () => {
  const created = await sendFromMake({ published: true, cedsTake: 'generated text' });
  expect(created.status).toBe(201);
  const { _id: id, published, cedsTake } = created.body.data;
  expect({ published, cedsTake }).toEqual({ published: false, cedsTake: '' });

  const hidden = { listed: Array(6).fill(false), statuses: Array(6).fill(404) };
  expect(await publicView(id)).toEqual(hidden);

  const waiting = await admin(request(app).get('/api/blog?needsTake=true'));
  expect(waiting.body.data.map((p) => p.slug)).toEqual(['flow-test']);
  expect((await admin(request(app).get('/api/blog/flow-test'))).status).toBe(200);

  for (const body of [
    { published: true }, { published: 'true' }, { published: true, cedsTake: ' \n ' }, { published: true, cedsTake: null },
    { published: null }, { published: true, cedsTake: { a: 1 } },
  ]) {
    expect((await edit(id, body)).status).toBe(400);
  }
  await edit(id, { $set: { published: true } });
  expect(await publicView(id)).toEqual(hidden);
  expect(requestSiteDeploy).not.toHaveBeenCalled();

  // Saving the take alone keeps it a draft, no longer waiting
  const saved = await edit(id, { cedsTake: 'First <b>thought</b>.\r\n\r\nSecond.', published: false });
  expect(saved.body.data.cedsTake).toBe('First <b>thought</b>.\n\nSecond.');
  expect((await admin(request(app).get('/api/blog?needsTake=true'))).body.data).toEqual([]);
  expect(await publicView(id)).toEqual(hidden);

  expect((await edit(id, { published: true })).status).toBe(200);
  expect(requestSiteDeploy).toHaveBeenCalledTimes(1);
  expect(await publicView(id)).toEqual({
    listed: Array(6).fill(true),
    statuses: [200, 200, 200, 200, 200, 301],
  });
  const page = await request(app).get('/blog/flow-test');
  expect(page.text).toContain('<p>Intro.</p><aside aria-label="Ced&#39;s Take"><h2>Ced&#39;s Take</h2><p>First &lt;b&gt;thought&lt;/b&gt;.</p><p>Second.</p></aside><p>Body.</p>');

  // The take can't be emptied while the post is live
  expect((await edit(id, { cedsTake: '' })).status).toBe(400);
  expect((await edit(id, { published: false })).status).toBe(200);
  expect(await publicView(id)).toEqual(hidden);
});

test('an admin-token create without a take is saved as a draft; with one it can publish', async () => {
  const draft = await admin(request(app).post('/api/blog')).send({ ...post, published: true });
  expect(draft.body.data.published).toBe(false);
  const live = await admin(request(app).post('/api/blog')).send({ ...post, slug: 'two', published: true, cedsTake: 'Mine' });
  expect(live.body.data.published).toBe(true);
});

test('posts already published without a take stay live and editable, with no box', async () => {
  expect((await edit(LEGACY_ID, { title: 'New title', cedsTake: '', published: true })).status).toBe(200);
  for (const slug of ['legacy', 'oldest']) {
    expect((await request(app).get(`/api/blog/${slug}`)).status).toBe(200);
    const page = await request(app).get(`/blog/${slug}`);
    expect(page.status).toBe(200);
    expect(page.text).not.toContain('Take');
  }
});

test('drafts and editing need a valid login', async () => {
  const bad = await request(app).get('/api/blog').set('Authorization', 'Bearer expired');
  expect(bad.status).toBe(401);
  expect((await request(app).put(`/api/blog/${LEGACY_ID}`).send({ published: false })).status).toBe(401);
});
