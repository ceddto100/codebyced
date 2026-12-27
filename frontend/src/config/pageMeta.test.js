import fs from 'fs';
import path from 'path';
import pageMeta from './pageMeta.json';

const backendPages = require('../../../backend/seo/pages').pages;

test('every page has its own title and description', () => {
  const values = Object.values(pageMeta);
  values.forEach(({ title, description }) => {
    expect(title).toBeTruthy();
    expect(description.length).toBeGreaterThan(50);
  });
  expect(new Set(values.map((m) => m.title)).size).toBe(values.length);
  expect(new Set(values.map((m) => m.description)).size).toBe(values.length);
});

test('covers every public route in App.js', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'App.js'), 'utf8');
  const routes = [...app.matchAll(/<Route path="([^"]+)" element=\{<(\w+)/g)]
    .filter(([, route, element]) => element !== 'Navigate' && !/^\/admin|[:*]/.test(route))
    .map(([, route]) => route);
  expect(routes.length).toBeGreaterThan(15);
  expect(Object.keys(pageMeta).sort()).toEqual(routes.sort());
});

test('matches the copy used by the Express server', () => {
  Object.entries(pageMeta).forEach(([route, { title, description, robots }]) => {
    expect(backendPages[route]).toMatchObject({ title, description });
    expect(backendPages[route].robots).toBe(robots);
  });
});
