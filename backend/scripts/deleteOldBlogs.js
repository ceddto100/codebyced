/**
 * Permanently delete old blog posts from MongoDB.
 *
 * Pick the posts one of two ways:
 *   --oldest 60            the 60 oldest posts
 *   --before 2026-07-01    every post dated before that day
 *
 * By default this is a DRY RUN: it only lists the posts it would delete.
 * Add --confirm to actually delete them. Before deleting, a full JSON backup
 * of those posts is written to backend/data/blog-backups/ so they can be
 * restored if needed.
 *
 * Usage (from the backend folder, with MONGODB_URI in backend/.env or the shell):
 *   node scripts/deleteOldBlogs.js --oldest 60
 *   node scripts/deleteOldBlogs.js --oldest 60 --confirm
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Blog = require('../models/Blog');

const args = process.argv.slice(2);
const getArg = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const oldest = getArg('--oldest');
const before = getArg('--before');
const confirm = args.includes('--confirm');

const fail = (msg) => { console.error(`\n${msg}\n`); process.exit(1); };

if (!oldest && !before) fail('Choose posts with --oldest <count> or --before <YYYY-MM-DD>.');
if (oldest && before) fail('Use either --oldest or --before, not both.');
if (oldest && !(parseInt(oldest, 10) > 0)) fail('--oldest needs a positive number, e.g. --oldest 60');
const beforeDate = before ? new Date(`${before}T00:00:00Z`) : null;
if (before && Number.isNaN(beforeDate.getTime())) fail('--before needs a date like 2026-07-01');

// Never fall back to a default database for a destructive script.
const uri = process.env.MONGODB_URI;
if (!uri) fail('MONGODB_URI is not set. Add it to backend/.env or run: MONGODB_URI="..." node scripts/deleteOldBlogs.js ...');

const postDate = (p) => new Date(p.date || p.createdAt || 0);
const fmt = (d) => d.toISOString().slice(0, 10);

(async () => {
  await mongoose.connect(uri);
  try {
    const all = await Blog.find({}).lean();
    all.sort((a, b) => postDate(a) - postDate(b) || String(a._id).localeCompare(String(b._id)));

    const targets = oldest
      ? all.slice(0, parseInt(oldest, 10))
      : all.filter((p) => postDate(p) < beforeDate);

    console.log(`\nDatabase: ${mongoose.connection.name} — ${all.length} blog posts in total.`);
    if (!targets.length) { console.log('No posts match. Nothing to delete.\n'); return; }

    console.log(`${targets.length} post(s) selected (oldest first):\n`);
    targets.forEach((p, i) => {
      console.log(`${String(i + 1).padStart(3)}. ${fmt(postDate(p))}  ${p.published ? '' : '[draft] '}${p.title}`);
    });
    console.log(`\nDates: ${fmt(postDate(targets[0]))} to ${fmt(postDate(targets[targets.length - 1]))}`);
    console.log(`${all.length - targets.length} post(s) will be kept.`);

    if (!confirm) {
      console.log('\nDRY RUN — nothing was deleted. Re-run with --confirm to delete these posts.\n');
      return;
    }

    const backupDir = path.join(__dirname, '..', 'data', 'blog-backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const backupFile = path.join(backupDir, `deleted-blogs-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(targets, null, 2));
    console.log(`\nBackup saved: ${backupFile}`);

    const result = await Blog.deleteMany({ _id: { $in: targets.map((p) => p._id) } });
    const remaining = await Blog.countDocuments({});
    console.log(`Deleted ${result.deletedCount} post(s) from MongoDB. ${remaining} post(s) remain.\n`);
  } finally {
    await mongoose.disconnect();
  }
})().catch((err) => fail(`Error: ${err.message}`));
