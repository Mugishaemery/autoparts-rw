// Seller photo upload and public photo serving.
const Image = require('../models/Image');
const { sendError } = require('../utils/respond');

// POST /api/seller/uploads  (the file was already checked by middleware/upload.js)
exports.upload = async (req, res, next) => {
  try {
    if (!req.file) return sendError(res, 400, 'NO_FILE', 'Please choose a photo.', 'Hitamo ifoto.');
    const img = await Image.create({ data: req.file.buffer, contentType: req.file.mimetype, size: req.file.size, owner: req.user._id });
    res.status(201).json({ success: true, id: img._id });
  } catch (e) { next(e); }
};

// GET /api/images/:id  (public, cached for a year because an image id never changes)
exports.serve = async (req, res, next) => {
  try {
    const img = await Image.findById(req.params.id).select('data contentType');
    if (!img) return sendError(res, 404, 'NOT_FOUND', 'Image not found.', 'Ifoto ntiyabonetse.');
    res.set({
      'Content-Type': img.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin', // helmet blocks this by default; images must load on our site
    });
    res.send(img.data);
  } catch (e) { next(e); }
};
