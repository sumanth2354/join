const express = require('express');
const https = require('https');
const { URL } = require('url');

const router = express.Router();

function proxyRequest(targetUrl, req, res, redirectCount = 0) {
  if (redirectCount > 5) {
    res.status(502).json({ success: false, message: 'Too many redirects from media source' });
    return;
  }
  const urlObj = new URL(targetUrl);
  const options = {
    method: 'GET',
    headers: {}
  };
  if (req.headers.range) {
    options.headers.Range = req.headers.range;
  }

  const request = https.request(urlObj, options, (response) => {
    // Follow redirects
    if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
      const location = response.headers.location;
      if (!location) {
        res.status(502).json({ success: false, message: 'Redirect without location' });
        return;
      }
      proxyRequest(location, req, res, redirectCount + 1);
      return;
    }

    // Set CORS and CORP headers for media
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    // Pass through relevant headers
    const passthroughHeaders = ['content-type', 'content-length', 'accept-ranges', 'content-range'];
    passthroughHeaders.forEach((h) => {
      if (response.headers[h]) res.setHeader(h, response.headers[h]);
    });

    res.status(response.statusCode);
    response.pipe(res);
  });

  request.on('error', (err) => {
    console.error('Media proxy error:', err.message);
    res.status(502).json({ success: false, message: 'Failed to proxy media' });
  });

  request.end();
}

// GET /api/media/drive/:id
router.get('/drive/:id', (req, res) => {
  const { id } = req.params;
  if (!id) return res.status(400).json({ success: false, message: 'Missing file id' });
  const driveUrl = `https://drive.google.com/uc?export=download&id=${id}`;
  proxyRequest(driveUrl, req, res);
});

module.exports = router;

