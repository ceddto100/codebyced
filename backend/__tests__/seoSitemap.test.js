const express = require('express');
const request = require('supertest');

jest.mock('../models/Blog', () => {
  const chain = { select: () => chain, sort: () => chain, limit: () => chain, lean: async () => [] };
  return { find: jest.fn(() => chain), findOne: jest.fn() };
});

const { createSeoFilesRouter } = require('../seo');

describe('sitemap.xml', () => {
  let xml;
  beforeAll(async () => {
    const app = express();
    app.use(createSeoFilesRouter());
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    xml = res.text;
  });

  test.each([
    '/apps',
    '/apps/qr-code-generator',
    '/apps/roi-calculator',
    '/apps/compound-interest-calculator',
  ])('includes %s', (p) => {
    expect(xml).toContain(`<loc>https://codebyced.com${p}</loc>`);
  });

  test('leaves out the noindex Kelly calculator', () => {
    expect(xml).not.toContain('kelly-criterion-calculator');
  });
});
