import { v2 as cloudinary } from 'cloudinary';
import './cloudinary.js'; // makes sure Cloudinary is configured

// Uploads the logo, shrunk to fit inside 400 x 400
export const uploadLogo = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'careloop/logos', resource_type: 'image', transformation: [{ width: 400, height: 400, crop: 'limit' }] },
      (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }))
    );
    stream.end(file.buffer);
  });

// Best effort: an old logo that cannot be removed never blocks anything
export const removeLogo = (publicId) => cloudinary.uploader.destroy(publicId, { resource_type: 'image' }).catch(() => {});
