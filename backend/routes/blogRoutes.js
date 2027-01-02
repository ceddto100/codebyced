const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');
const { slugify, isObjectId } = require('../utils/slugify');
const { requestSiteDeploy } = require('../services/siteDeploy');
const { optionalAuth } = require('../middleware/auth');
const {
  PUBLIC_FILTER, NEEDS_TAKE_FILTER, hasTake, readPostFields, publishingError
} = require('../utils/blogPublishing');

// Accepts either a readable slug ("my-first-post") or a legacy Mongo id.
const findByIdOrSlug = (idOrSlug) => (
  isObjectId(idOrSlug)
    ? Blog.findById(idOrSlug)
    : Blog.findOne({ slug: String(idOrSlug).toLowerCase() })
);

// GET all blog posts. Drafts are only listed for a logged-in admin.
router.get('/', optionalAuth, async (req, res) => {
  try {
    // Optional query params for filtering
    const filter = {};
    if (req.query.tag) {
      filter.tags = req.query.tag;
    }
    if (req.query.published) {
      filter.published = req.query.published === 'true';
    }
    if (!req.admin && filter.published !== true) {
      Object.assign(filter, PUBLIC_FILTER);
    }
    // Admin only: drafts waiting for Ced's Take
    if (req.admin && req.query.needsTake === 'true') {
      Object.assign(filter, NEEDS_TAKE_FILTER);
    }

    // Add search functionality
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get blogs with pagination
    const blogs = await Blog.find(filter)
      .sort({ date: -1, _id: -1 }) // Sort by date desc (_id keeps page order stable)
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const total = await Blog.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: blogs.length,
      total,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit)
      },
      data: blogs
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// GET a single blog post (by slug or legacy id). For visitors a draft doesn't exist.
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const blog = await findByIdOrSlug(req.params.id);
    
    if (!blog || (blog.published === false && !req.admin)) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: blog
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// POST a new blog post
// Without Ced's Take it is always saved as a draft, whatever the request asks for.
router.post('/', async (req, res) => {
  try {
    // The automation may retry; never make a second copy of the same post.
    // Without a slug, the post's slug comes from its title, so check that one.
    const automationSlug = req.blogAutomation ? slugify(req.body.slug || req.body.title) : '';
    if (automationSlug) {
      const existing = await Blog.findOne({ slug: automationSlug });
      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'A post with this slug already exists',
          data: { _id: existing._id, slug: existing.slug, published: existing.published }
        });
      }
    }

    const fields = readPostFields(req.body);
    fields.published = fields.published === true && hasTake(fields.cedsTake);
    const blog = await Blog.create(fields);
    if (blog.published) requestSiteDeploy();

    res.status(201).json({
      success: true,
      data: blog
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// PUT (update) a blog post
// Slugs stay stable when the title changes (so links never break); they only
// change when the author explicitly edits the slug field.
// A draft can only be published once Ced's Take is filled in.
router.put('/:id', async (req, res) => {
  try {
    const update = readPostFields(req.body);
    if (Object.prototype.hasOwnProperty.call(update, 'slug')) {
      const requested = slugify(update.slug);
      if (requested) {
        update.slug = await Blog.generateUniqueSlug(requested, req.params.id);
      } else {
        delete update.slug;
      }
    }

    const before = await Blog.findById(req.params.id).select('published cedsTake');
    if (!before) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    const notAllowed = publishingError(before, update);
    if (notAllowed) {
      return res.status(400).json({ success: false, error: notAllowed });
    }

    const blog = await Blog.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    );
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }

    if (!blog.slug) {
      blog.slug = await Blog.generateUniqueSlug(blog.title, blog._id);
      await Blog.updateOne({ _id: blog._id }, { $set: { slug: blog.slug } });
    }
    
    // Published, edited while public, or just unpublished. Draft edits don't count.
    if (blog.published || before.published) requestSiteDeploy();

    res.status(200).json({
      success: true,
      data: blog
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

// DELETE a blog post
router.delete('/:id', async (req, res) => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    
    if (!blog) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    if (blog.published) requestSiteDeploy();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

module.exports = router;