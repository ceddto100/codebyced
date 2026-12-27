// Runs after `react-scripts build` (see package.json).
//
//   1. Writes build/<page>/index.html for every static page, each with its own title,
//      description and canonical (from src/config/pageMeta.json). Without this every
//      page on Vercel is the same index.html until React loads.
//   2. Saves every published post to build/blog-data, which api/blog-ssr.js serves
//      when the API on Render is asleep or down.
//
// A failed snapshot never fails the build: it falls back to the live site's previous
// snapshot, and then to none.

const fs = require('fs');
const path = require('path');
const { SITE_URL, buildHead, fillTemplate, absoluteUrl } = require('../server/html');
const { fetchPosts, isPublic, toPost, toSummary } = require('../server/blogApi');
const pageMeta = require('../src/config/pageMeta.json');

const BUILD_DIR = path.join(__dirname, '..', 'build');
const API_BUDGET_MS = Number(process.env.SNAPSHOT_TIMEOUT_MS) || 150000; // Render can take a minute to wake
const MAX_POSTS = 5000;

function write(file, contents) {
  const target = path.join(BUILD_DIR, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}

function prerenderPages() {
  const template = fs.readFileSync(path.join(BUILD_DIR, 'index.html'), 'utf8');
  // "/" is index.html itself (also the template and the fallback page); /blog is server-rendered.
  const paths = Object.keys(pageMeta).filter((p) => p !== '/' && p !== '/blog');
  paths.forEach((p) => {
    const { title, description, robots, image } = pageMeta[p];
    write(`${p.slice(1)}/index.html`, fillTemplate(template, buildHead({
      title,
      description,
      canonical: `${SITE_URL}${p}`,
      image: image && absoluteUrl(image),
      extra: robots ? `<meta data-react-helmet="true" name="robots" content="${robots}" />` : ''
    })));
  });
  console.log(`prerender: wrote ${paths.length} static pages`);
}

async function fetchJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function previousSnapshot() {
  const index = await fetchJson(`${SITE_URL}/blog-data/index.json`);
  const posts = [];
  for (let i = 0; i < index.length; i += 10) {
    posts.push(...await Promise.all(
      index.slice(i, i + 10).map((p) => fetchJson(`${SITE_URL}/blog-data/posts/${p.slug}.json`))
    ));
  }
  return posts;
}

async function snapshotPosts() {
  let posts;
  try {
    posts = await fetchPosts(MAX_POSTS, API_BUDGET_MS);
  } catch (err) {
    console.warn(`prerender: blog API unavailable (${err.message}); reusing the live site's snapshot`);
    posts = await previousSnapshot();
  }
  const usable = posts.filter((p) => isPublic(p) && /^[a-z0-9-]+$/.test(p.slug || ''));
  usable.forEach((p) => write(`blog-data/posts/${p.slug}.json`, JSON.stringify(toPost(p))));
  write('blog-data/index.json', JSON.stringify(usable.map(toSummary)));
  console.log(`prerender: saved ${usable.length} blog posts`);
}

async function main() {
  // The Express server renders these pages itself, and is the API we'd be calling.
  if (process.env.RENDER || process.env.RAILWAY_ENVIRONMENT) return;
  prerenderPages();
  try {
    await snapshotPosts();
  } catch (err) {
    console.warn(`prerender: no blog snapshot in this build (${err.message})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
