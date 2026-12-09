const express = require('express');
const path = require('path');
const backendApp = require('./backend/app');
const { createSeoMiddleware } = require('./backend/seo');

const app = express();
const buildDir = path.join(__dirname, 'frontend/build');

// Behind Render/Railway's proxy: trust X-Forwarded-* for host/protocol
app.set('trust proxy', true);

// API + /share routes (must be before serving static files)
app.use('/', backendApp);

// Per-page titles/descriptions/canonicals, pre-rendered blog HTML,
// 301s from old /blog/<id> URLs, sitemap.xml, ads.txt and real 404s.
app.use(createSeoMiddleware({ buildDir }));

// Static assets from the React build. index:false so "/" goes through the SEO layer.
app.use(express.static(buildDir, {
  index: false,
  setHeaders: (res, filePath) => {
    if (filePath.includes(`${path.sep}static${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

// Anything left (e.g. a missing asset) is a real 404
app.use((req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
