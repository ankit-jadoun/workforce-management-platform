import { v2 } from 'cloudinary';
import { env } from '../config/env.js';

export const cloudinaryStorageEnabled = () => Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (cloudinaryStorageEnabled()) {
  v2.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
    urlAnalytics: false,
  });
}

export { v2 as cloudinary };
