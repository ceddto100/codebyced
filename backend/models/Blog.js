const mongoose = require('mongoose');
const { slugify } = require('../utils/slugify');

const blogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Blog title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  // Human-readable URL segment, e.g. /blog/how-i-automated-my-invoices
  slug: {
    type: String,
    trim: true,
    lowercase: true,
    unique: true,
    sparse: true,
    index: true
  },
  author: {
    type: String,
    trim: true,
    default: 'Cedrick Carter'
  },
  excerpt: {
    type: String,
    required: [true, 'Blog excerpt is required'],
    trim: true,
    maxlength: [500, 'Excerpt cannot be more than 500 characters']
  },
  content: {
    type: String,
    required: [true, 'Blog content is required']
  },
  // Ced's own commentary, plain text with blank lines between paragraphs.
  // Only ever written by hand in the admin; never filled in automatically.
  cedsTake: {
    type: String,
    trim: true,
    default: ''
  },
  tags: {
    type: [String],
    default: []
  },
  coverImage: {
    type: String,
    default: ''
  },
  date: {
    type: Date,
    default: Date.now
  },
  published: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Find a slug that is not used by another post: "my-post", "my-post-2", ...
blogSchema.statics.generateUniqueSlug = async function generateUniqueSlug(source, excludeId = null) {
  const base = slugify(source) || 'post';
  let candidate = base;
  let n = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await this.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
};

// Give every new post a slug derived from its title (or the slug the author typed).
blogSchema.pre('validate', async function assignSlug(next) {
  try {
    if (!this.slug || this.isModified('slug')) {
      this.slug = await this.constructor.generateUniqueSlug(this.slug || this.title, this._id);
    }
    next();
  } catch (err) {
    next(err);
  }
});

// One-time migration helper: posts created before slugs existed get one now.
blogSchema.statics.backfillSlugs = async function backfillSlugs() {
  const missing = await this.find({ $or: [{ slug: { $exists: false } }, { slug: null }, { slug: '' }] });
  for (const post of missing) {
    // eslint-disable-next-line no-await-in-loop
    const slug = await this.generateUniqueSlug(post.title, post._id);
    // updateOne skips full-document validation so legacy posts never block the migration
    // eslint-disable-next-line no-await-in-loop
    await this.updateOne({ _id: post._id }, { $set: { slug } });
  }
  return missing.length;
};

// Add a text index for search functionality
blogSchema.index({ title: 'text', content: 'text', excerpt: 'text' });

module.exports = mongoose.model('Blog', blogSchema);