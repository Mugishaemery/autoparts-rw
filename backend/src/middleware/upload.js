// Safe image upload (NFR2): only jpg/png/jpeg/webp, max 5 MB, and the real file bytes must match.
// Files stay in memory (nothing is written to disk) because we only forward them to the AI service.
const multer = require('multer');
const { sendError } = require('../utils/respond');
const { detectType } = require('../utils/imageType');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error('BAD_TYPE');
    err.code = 'BAD_TYPE';
    cb(err);
  },
});

// The browser can lie about the file type, so we read the first bytes ("magic numbers") and use THAT type.

exports.singleImage = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'FILE_TOO_BIG', 'The photo is too big (max 5 MB).', 'Ifoto ni nini cyane (ntirenze 5 MB).');
    }
    if (err && err.code === 'BAD_TYPE') {
      return sendError(res, 400, 'BAD_FILE_TYPE', 'Please choose a JPG, PNG or WEBP photo.', 'Hitamo ifoto ya JPG, PNG cyangwa WEBP.');
    }
    if (err) return next(err);
    const real = req.file && detectType(req.file.buffer);
    if (req.file && !real) {
      return sendError(res, 400, 'BAD_FILE_TYPE', 'Please choose a JPG, PNG or WEBP photo.', 'Hitamo ifoto ya JPG, PNG cyangwa WEBP.');
    }
    if (req.file) req.file.mimetype = real;
    next();
  });
};
