import { open, unlink } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { privateUploadDirectory } from './employee.upload.js';
import { AppError } from '../../utils/app-error.js';

const signatures: Record<string, Buffer> = {
  'application/pdf': Buffer.from('%PDF-'),
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
};

export async function assertFileSignature(path: string, mimeType: string): Promise<void> {
  const signature = signatures[mimeType];
  if (!signature) throw new AppError(400, 'FILE_TYPE_NOT_ALLOWED', 'Upload a PDF, JPEG, or PNG file.');
  const handle = await open(path, 'r');
  try {
    const bytes = Buffer.alloc(signature.length);
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
    if (bytesRead < signature.length || !bytes.subarray(0, bytesRead).equals(signature)) {
      throw new AppError(400, 'FILE_CONTENT_INVALID', 'The file contents do not match the selected file type.');
    }
  } finally { await handle.close(); }
}

export const privateFilePath = (storageKey: string) => {
  if (!/^[0-9a-f-]{36}\.(pdf|jpe?g|png)$/i.test(storageKey)) {
    throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  }
  return resolve(privateUploadDirectory, storageKey);
};

export const safeFileName = (name: string) => basename(name).replace(/[\\/]/g, '_').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 120) || 'employee-file';

export async function removePrivateFile(path: string): Promise<void> {
  await unlink(path).catch(() => undefined);
}
