const express = require('express');
const multer = require('multer');
const Automation = require('../models/Automation');
const { automationSeed } = require('../data/automationSeed');
const { cloudinary, hasCloudinaryConfig } = require('../config/cloudinary');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const uploadAudio = upload.single('audio');
const uploadVideo = upload.single('video');

const serializeAutomation = (record) => ({
  id: record.automationId,
  name: record.name,
  description: record.description,
  makeSharedLink: record.makeSharedLink,
  demoAudioUrl: record.demoAudioUrl || record.demoVideoUrl,
  demoVideoUrl: record.demoVideoUrl || record.demoAudioUrl,
  stripeCheckoutLink: record.stripeCheckoutLink,
});

router.get('/', async (req, res) => {
  try {
    // Pagination is opt-in: only applied when ?page= is passed (used by the admin).
    // Without it, every automation is returned (used by the public page).
    const paginate = req.query.page !== undefined;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

    let query = Automation.find({}).sort({ createdAt: -1, _id: -1 });
    if (paginate) query = query.skip((page - 1) * limit).limit(limit);
    const records = await query;
    const total = paginate ? await Automation.countDocuments({}) : records.length;

    if (!records.length && total === 0) {
      return res.status(200).json({
        success: true,
        source: 'seed',
        data: automationSeed.map((item) => ({
          id: item.automationId,
          name: item.name,
          description: item.description,
          makeSharedLink: item.makeSharedLink,
          demoAudioUrl: item.demoAudioUrl || item.demoVideoUrl,
          demoVideoUrl: item.demoVideoUrl || item.demoAudioUrl,
          stripeCheckoutLink: item.stripeCheckoutLink,
        })),
      });
    }

    return res.status(200).json({
      success: true,
      source: 'database',
      count: records.length,
      total,
      ...(paginate && {
        pagination: { current: page, pages: Math.ceil(total / limit), limit },
      }),
      data: records.map(serializeAutomation),
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const created = await Automation.create({
      automationId: req.body.id,
      name: req.body.name,
      description: req.body.description,
      makeSharedLink: req.body.makeSharedLink,
      demoAudioUrl: req.body.demoAudioUrl || req.body.demoVideoUrl,
      demoVideoUrl: req.body.demoVideoUrl || req.body.demoAudioUrl,
      stripeCheckoutLink: req.body.stripeCheckoutLink,
    });

    return res.status(201).json({ success: true, data: serializeAutomation(created) });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/automations/:id
router.put('/:id', async (req, res) => {
  try {
    const existing = await Automation.findOne({ automationId: req.params.id });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Automation not found' });
    }

    const fields = ['name', 'description', 'makeSharedLink', 'demoAudioUrl', 'demoVideoUrl', 'stripeCheckoutLink'];
    fields.forEach(f => { if (req.body[f] !== undefined) existing[f] = req.body[f]; });
    await existing.save();

    return res.status(200).json({ success: true, data: serializeAutomation(existing) });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
});

// DELETE /api/automations/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Automation.findOneAndDelete({ automationId: req.params.id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Automation not found' });
    }
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/:id/upload-demo', async (req, res) => {
  const handleUpload = (handler) => new Promise((resolve, reject) => {
    handler(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  try {
    await handleUpload(uploadAudio);

    if (!req.file) {
      await handleUpload(uploadVideo);
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Audio file is required in `audio` field.' });
    }

    if (!hasCloudinaryConfig) {
      return res.status(500).json({
        success: false,
        error: 'Cloudinary credentials are not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.',
      });
    }

    const existing = await Automation.findOne({ automationId: req.params.id });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Automation not found.' });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'codebyced/automations',
          resource_type: 'video',
          public_id: `${req.params.id}-audio-${Date.now()}`,
          overwrite: true,
        },
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    existing.demoAudioUrl = uploadResult.secure_url;
    existing.demoVideoUrl = uploadResult.secure_url;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Audio uploaded and linked to automation.',
      data: serializeAutomation(existing),
      cloudinary: {
        publicId: uploadResult.public_id,
        secureUrl: uploadResult.secure_url,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
