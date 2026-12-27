const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');
const { slugify, isObjectId } = require('../utils/slugify');
const { requestSiteDeploy } = require('../services/siteDeploy');

// Accepts either a readable slug ("my-first-post") or a legacy Mongo id.
const findByIdOrSlug = (idOrSlug) => (
  isObjectId(idOrSlug)
    ? Blog.findById(idOrSlug)
    : Blog.findOne({ slug: String(idOrSlug).toLowerCase() })
);

// GET all blog posts
router.get('/', async (req, res) => {
  try {
    // Optional query params for filtering
    const filter = {};
    if (req.query.tag) {
      filter.tags = req.query.tag;
    }
    if (req.query.published) {
      filter.published = req.query.published === 'true';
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

// GET a single blog post (by slug or legacy id)
router.get('/:id', async (req, res) => {
  try {
    const blog = await findByIdOrSlug(req.params.id);
    
    if (!blog) {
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

    const blog = await Blog.create(req.body);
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
router.put('/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    delete update._id;
    if (Object.prototype.hasOwnProperty.call(update, 'slug')) {
      const requested = slugify(update.slug);
      if (requested) {
        update.slug = await Blog.generateUniqueSlug(requested, req.params.id);
      } else {
        delete update.slug;
      }
    }

    const before = await Blog.findById(req.params.id).select('published');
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
    if (blog.published || before?.published) requestSiteDeploy();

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