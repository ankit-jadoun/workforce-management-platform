import { mkdirSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

const storagePath = resolve(process.cwd(), env.UPLOAD_DIRECTORY);
const mimeByExtension: Record<string, string> = {
  '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
};

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => {
    try { mkdirSync(storagePath, { recursive: true }); callback(null, storagePath); }
    catch (error) { callback(error as Error, storagePath); }
  },
  filename: (_request, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
});

function fileFilter(photoOnly: boolean): multer.Options['fileFilter'] {
  return (_request, file, callback) => {
    const extension = extname(file.originalname).toLowerCase();
    const allowed = mimeByExtension[extension] === file.mimetype && (!photoOnly || ['.jpg', '.jpeg', '.png'].includes(extension));
    if (!allowed) callback(new AppError(400, 'FILE_TYPE_NOT_ALLOWED', 'Upload a PDF, JPEG, or PNG file.'));
    else callback(null, true);
  };
}

export const uploadEmployeeDocument = multer({
  storage, fileFilter: fileFilter(false), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, parts: 2 },
}).single('document');

export const uploadEmployeePhoto = multer({
  storage, fileFilter: fileFilter(true), limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 0, parts: 1 },
}).single('photo');

export const privateUploadDirectory = storagePath;
