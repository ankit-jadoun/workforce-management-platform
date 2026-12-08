import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { cloudinary } from './cloudinary-client.js';
import { AppError } from '../utils/app-error.js';

export async function uploadCloudDocument(path: string, employeeId: string): Promise<string> {
  const extension = extname(path).toLowerCase();
  const publicId = 'workforce/' + employeeId + '/' + randomUUID() + extension;
  try {
    const result = await cloudinary.uploader.upload(path, {
      public_id: publicId, resource_type: 'raw', type: 'authenticated', overwrite: false,
      unique_filename: false, use_filename: false,
    });
    return result.public_id;
  } catch (error) {
    console.error('Cloudinary document upload failed.', error);
    throw new AppError(502, 'DOCUMENT_STORAGE_UNAVAILABLE', 'Document storage is temporarily unavailable.');
  }
}

export async function downloadCloudDocument(publicId: string, extension: string): Promise<Buffer> {
  if (!/^workforce\/[a-f\d]{24}\/[a-f\d-]{36}\.(pdf|jpe?g|png)$/i.test(publicId)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  }
  const url = cloudinary.utils.private_download_url(publicId, extension.replace(/^\./, ''), {
    resource_type: 'raw', type: 'authenticated', attachment: true, expires_at: Math.floor(Date.now() / 1000) + 90,
  });
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error('Cloudinary did not return the employee document.');
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > 5 * 1024 * 1024) throw new Error('Cloudinary document exceeds the configured limit.');
    return buffer;
  } catch (error) {
    console.error('Cloudinary document download failed.', error);
    throw new AppError(502, 'DOCUMENT_STORAGE_UNAVAILABLE', 'Document storage is temporarily unavailable.');
  }
}

export async function deleteCloudDocument(publicId: string): Promise<void> {
  if (!/^workforce\/[a-f\d]{24}\/[a-f\d-]{36}\.(pdf|jpe?g|png)$/i.test(publicId)) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
  } catch (error) { console.error('Cloudinary document cleanup failed.', error); }
}

