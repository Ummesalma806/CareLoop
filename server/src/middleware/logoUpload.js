import multer from 'multer';
import ApiError from '../utils/ApiError.js';

// One small image, kept in memory and then sent to Cloudinary (no SVG, to avoid script injection)
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'Logo must be a JPG, PNG or WEBP image')),
});

export const readLogo = (req, res, next) =>
  parser.single('logo')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Logo must be 1 MB or smaller'));
    if (err.code === 'LIMIT_UNEXPECTED_FILE') return next(new ApiError(400, 'Upload one image'));
    next(err);
  });
