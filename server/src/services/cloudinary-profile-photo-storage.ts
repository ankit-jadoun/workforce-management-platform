import { randomUUID } from 'node:crypto';
import { cloudinary, cloudinaryStorageEnabled } from './cloudinary-client.js';
import { AppError } from '../utils/app-error.js';

const photoKeyPattern = /^workforce\/[a-f\d]{24}\/photos\/[a-f\d-]{36}$/i;
const maxPhotoBytes = 3 * 1024 * 1024;

export async function uploadCloudProfilePhoto(path: string, employeeId: string): Promise<string> {
  if (!cloudinaryStorageEnabled()) throw new AppError(503, 'PHOTO_STORAGE_UNAVAILABLE', 'Cloudinary storage is not configured.');
  const publicId = 'workforce/' + employeeId + '/photos/' + randomUUID();
  try {
    const result = await cloudinary.uploader.upload(path, {
      public_id: publicId, resource_type: 'image', type: 'authenticated', overwrite: false,
      unique_filename: false, use_filename: false,
    });
    return result.public_id;
  } catch (error) {
    console.error('Cloudinary profile photo upload failed.', error);
    throw new AppError(502, 'PHOTO_STORAGE_UNAVAILABLE', 'Profile photo storage is temporarily unavailable.');
  }
}

export async function downloadCloudProfilePhoto(publicId: string, mimeType: string): Promise<Buffer> {
  const format = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : '';
  if (!photoKeyPattern.test(publicId) || !format) {
    throw new AppError(404, 'PHOTO_NOT_FOUND', 'Profile photo not found.');
  }
  if (!cloudinaryStorageEnabled()) throw new AppError(503, 'PHOTO_STORAGE_UNAVAILABLE', 'Cloudinary storage is not configured.');
  try {
    const url = cloudinary.utils.private_download_url(publicId, format, {
      resource_type: 'image', type: 'authenticated', expires_at: Math.floor(Date.now() / 1000) + 90,
    });
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok || !response.body) throw new Error('Cloudinary did not return the profile photo.');
    const contentLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > maxPhotoBytes) throw new Error('Cloudinary profile photo exceeds the upload limit.');
    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxPhotoBytes) {
          await reader.cancel();
          throw new Error('Cloudinary profile photo exceeds the upload limit.');
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks, size);
  } catch (error) {
    console.error('Cloudinary profile photo download failed.', error);
    throw new AppError(502, 'PHOTO_STORAGE_UNAVAILABLE', 'Profile photo is temporarily unavailable.');
  }
}

export async function deleteCloudProfilePhoto(publicId: string): Promise<void> {
  if (!photoKeyPattern.test(publicId) || !cloudinaryStorageEnabled()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image', type: 'authenticated', invalidate: true });
  } catch (error) {
    console.error('Cloudinary profile photo cleanup failed.', error);
  }
}
