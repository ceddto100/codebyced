const express = require('express');
const request = require('supertest');

// Missing from the committed node_modules; these tests don't use it.
jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }), { virtual: true });

const mockBlog = {
  create: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
};
jest.mock('../models/Blog', () => mockBlog);
const Blog = mockBlog;

const HOOK = 'https://api.vercel.com/v1/integrations/deploy/prj_x/secret';

describe('which changes request a deploy', () => {
  let app;
  let requestSiteDeploy;
  beforeAll(() => {
    jest.isolateModules(() => {
      jest.doMock('../services/siteDeploy', () => ({ requestSiteDeploy: jest.fn() }));
      requestSiteDeploy = require('../services/siteDeploy').requestSiteDeploy;
      app = express();
      app.use(express.json());
      app.use('/blog', require('../routes/blogRoutes'));
      jest.dontMock('../services/siteDeploy');
    });
  });
  beforeEach(() => requestSiteDeploy.mockClear());

  const put = async (was, now) => {
    Blog.findById.mockReturnValue({ select: async () => ({ published: was }) });
    Blog.findByIdAndUpdate.mockResolvedValue({ _id: '1', slug: 's', published: now });
    expect((await request(app).put('/blog/1').send({ title: 'x' })).status).toBe(200);
  };

  test.each([
    ['publishing a draft', false, true, 1],
    ['editing a public post', true, true, 1],
    ['unpublishing', true, false, 1],
    ['editing a draft', false, false, 0],
  ])('%s', async (_name, was, now, calls) => {
    await put(was, now);
    expect(requestSiteDeploy).toHaveBeenCalledTimes(calls);
  });

  test.each([[true, 1], [false, 0]])('create and delete with published=%s', async (published, calls) => {
    Blog.create.mockResolvedValue({ published });
    Blog.findByIdAndDelete.mockResolvedValue({ published });
    expect((await request(app).post('/blog').send({ title: 'x' })).status).toBe(201);
    expect(requestSiteDeploy).toHaveBeenCalledTimes(calls);
    expect((await request(app).delete('/blog/1')).status).toBe(200);
    expect(requestSiteDeploy).toHaveBeenCalledTimes(calls * 2);
  });
});

describe('requestSiteDeploy', () => {
  const { requestSiteDeploy, QUIET_MS } = jest.requireActual('../services/siteDeploy');
  let errors;
  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete process.env.VERCEL_DEPLOY_HOOK_URL;
  });

  test('does nothing without a valid hook', async () => {
    requestSiteDeploy();
    process.env.VERCEL_DEPLOY_HOOK_URL = 'https://example.com/hook';
    requestSiteDeploy();
    await jest.advanceTimersByTimeAsync(QUIET_MS * 2);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('several changes become one deploy', async () => {
    process.env.VERCEL_DEPLOY_HOOK_URL = HOOK;
    requestSiteDeploy();
    await jest.advanceTimersByTimeAsync(QUIET_MS / 2);
    requestSiteDeploy();
    await jest.advanceTimersByTimeAsync(QUIET_MS * 2);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(HOOK, expect.objectContaining({ method: 'POST' }));
  });

  test('retries once and never logs the hook', async () => {
    process.env.VERCEL_DEPLOY_HOOK_URL = HOOK;
    fetch.mockRejectedValue(new Error('down'));
    requestSiteDeploy();
    await jest.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(errors.mock.calls)).not.toContain('secret');
  });
});
