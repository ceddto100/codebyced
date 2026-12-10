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
  verify: jest.fn(() => { throw new Error('invalid token'); }),
}), { virtual: true });
jest.mock('bcrypt', () => ({ compare: jest.fn() }), { virtual: true });

jest.mock('../models/Blog', () => ({
  findOne: jest.fn(),
  create: jest.fn(),
}));

const KEY = 'k'.repeat(40);
process.env.BLOG_AUTOMATION_KEY = KEY;
process.env.JWT_SECRET = 'test-secret';

const Blog = require('../models/Blog');
const app = require('../app');

const post = {
  title: 'Test post',
  slug: 'test-post',
  excerpt: 'Short summary',
  content: '<p>Hello</p>',
  tags: 'AI, News',
  coverImage: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
  published: true,
  author: 'Someone else',
};

beforeEach(() => {
  jest.clearAllMocks();
  Blog.findOne.mockResolvedValue(null);
  Blog.create.mockImplementation(async (body) => ({ _id: 'abc', ...body }));
});

test('creates a draft with a valid key, ignoring published and extra fields', async () => {
  const res = await request(app).post('/api/blog').set('X-Automation-Key', KEY).send(post);
  expect(res.status).toBe(201);
  expect(Blog.create).toHaveBeenCalledWith({
    title: 'Test post',
    slug: 'test-post',
    excerpt: 'Short summary',
    content: '<p>Hello</p>',
    tags: ['AI', 'News'],
    coverImage: 'https://res.cloudinary.com/demo/image/upload/x.jpg',
    published: false,
  });
});

test('returns 409 instead of a duplicate when the slug exists', async () => {
  Blog.findOne.mockResolvedValue({ _id: 'old', slug: 'test-post', published: true });
  const res = await request(app).post('/api/blog').set('X-Automation-Key', KEY).send(post);
  expect(res.status).toBe(409);
  expect(Blog.create).not.toHaveBeenCalled();
});

test('checks the title-based slug when the request sends no slug', async () => {
  Blog.findOne.mockResolvedValue({ _id: 'old', slug: 'test-post', published: false });
  const { slug, ...noSlug } = post;
  const res = await request(app).post('/api/blog').set('X-Automation-Key', KEY).send(noSlug);
  expect(Blog.findOne).toHaveBeenCalledWith({ slug: 'test-post' });
  expect(res.status).toBe(409);
  expect(Blog.create).not.toHaveBeenCalled();
});

test('rejects a wrong key', async () => {
  const res = await request(app).post('/api/blog').set('X-Automation-Key', 'x'.repeat(40)).send(post);
  expect(res.status).toBe(401);
  expect(Blog.create).not.toHaveBeenCalled();
});

test('the key cannot edit or delete posts', async () => {
  const put = await request(app).put('/api/blog/abc').set('X-Automation-Key', KEY).send({ published: true });
  const del = await request(app).delete('/api/blog/abc').set('X-Automation-Key', KEY);
  expect(put.status).toBe(401);
  expect(del.status).toBe(401);
});

test('the key does not work on other sections', async () => {
  const res = await request(app).post('/api/projects').set('X-Automation-Key', KEY).send({ title: 'x' });
  expect(res.status).toBe(401);
});

test('a short key on the server turns the feature off', async () => {
  process.env.BLOG_AUTOMATION_KEY = 'short';
  const res = await request(app).post('/api/blog').set('X-Automation-Key', 'short').send(post);
  expect(res.status).toBe(401);
  process.env.BLOG_AUTOMATION_KEY = KEY;
});
