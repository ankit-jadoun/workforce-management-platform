import { access } from 'node:fs/promises';
import { extname } from 'node:path';
import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { assertCanManageEmployees, assertCanViewEmployee, assertDocumentsVisible, canManageEmployees } from './employee.access.js';
import { Employee } from './employee.model.js';
import { EmployeeDocument } from './employee-document.model.js';
import { assertFileSignature, privateFilePath, removePrivateFile, safeFileName } from './employee.files.js';
import { deleteCloudDocument, downloadCloudDocument, uploadCloudDocument } from '../../services/cloudinary-document-storage.js';
import { cloudinaryStorageEnabled } from '../../services/cloudinary-client.js';
import { selfUploadCategories, type DocumentCategory } from './employee-document.schemas.js';

async function getProfile(employeeId: string) {
  if (!Types.ObjectId.isValid(employeeId)) return null;
  return Employee.findById(employeeId);
}

async function requireVisibleProfile(employeeId: string, actor: AuthContext) {
  const employee = await getProfile(employeeId);
  if (!employee || (employee.isDeleted && !canManageEmployees(actor))) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  }
  return employee;
}

export async function listEmployeeDocuments(employeeId: string, actor: AuthContext) {
  const employee = await requireVisibleProfile(employeeId, actor);
  await assertDocumentsVisible(actor, employee);
  const documents = await EmployeeDocument.find({ employeeId }).sort({ createdAt: -1 }).lean();
  return documents.map((item) => ({
    id: String(item._id), name: item.originalName, mimeType: item.mimeType, size: item.size,
    category: item.category ?? 'other', canDelete: canManageEmployees(actor) || String(item.uploadedBy) === actor.userId,
    uploadedAt: item.createdAt, downloadUrl: `/employees/${employeeId}/documents/${item._id}`,
  }));
}

function assertCanUploadForProfile(actor: AuthContext, employee: { userId?: Types.ObjectId | null }, category: DocumentCategory) {
  if (canManageEmployees(actor)) return;
  if (!employee.userId || String(employee.userId) !== actor.userId) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  }
  if (!selfUploadCategories.includes(category)) {
    throw new AppError(403, 'DOCUMENT_CATEGORY_RESTRICTED', 'This document category must be uploaded by HR.');
  }
}

export async function addEmployeeDocument(employeeId: string, actor: AuthContext, file: Express.Multer.File | undefined, category: DocumentCategory) {
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose a file to upload.');
  let saved = false; let provider: 'local' | 'cloudinary' = 'local'; let storageKey = '';
  try {
    const employee = await requireVisibleProfile(employeeId, actor);
    if (employee.isDeleted) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
    assertCanUploadForProfile(actor, employee, category);
    await assertFileSignature(file.path, file.mimetype);
    if (cloudinaryStorageEnabled()) {
      provider = 'cloudinary';
      storageKey = await uploadCloudDocument(file.path, employeeId);
    } else storageKey = file.filename;
    const document = await EmployeeDocument.create({
      employeeId: employee._id, originalName: safeFileName(file.originalname), category,
      storageProvider: provider, storageKey, mimeType: file.mimetype, size: file.size, uploadedBy: actor.userId,
    });
    saved = true;
    return { id: String(document._id), name: document.originalName, category: document.category, mimeType: document.mimeType, size: document.size, uploadedAt: document.createdAt };
  } catch (error) {
    if (provider === 'cloudinary' && storageKey) await deleteCloudDocument(storageKey);
    throw error;
  } finally { if (provider === 'cloudinary' || !saved) await removePrivateFile(file.path); }
}

export async function employeeDocumentFile(employeeId: string, documentId: string, actor: AuthContext) {
  const employee = await requireVisibleProfile(employeeId, actor);
  await assertDocumentsVisible(actor, employee);
  if (!Types.ObjectId.isValid(documentId)) throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  const document = await EmployeeDocument.findOne({ _id: documentId, employeeId }).lean();
  if (!document) throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  if ((document.storageProvider ?? 'local') === 'cloudinary') {
    return { buffer: await downloadCloudDocument(document.storageKey, extname(document.originalName)), name: document.originalName, mimeType: document.mimeType };
  }
  const path = privateFilePath(document.storageKey);
  await access(path).catch(() => { throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.'); });
  return { path, name: document.originalName, mimeType: document.mimeType };
}

export async function deleteEmployeeDocument(employeeId: string, documentId: string, actor: AuthContext) {
  const employee = await requireVisibleProfile(employeeId, actor);
  await assertDocumentsVisible(actor, employee);
  if (!Types.ObjectId.isValid(documentId)) throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  const document = await EmployeeDocument.findOne({ _id: documentId, employeeId });
  if (!document) throw new AppError(404, 'FILE_NOT_FOUND', 'File not found.');
  if (!canManageEmployees(actor) && String(document.uploadedBy) !== actor.userId) {
    throw new AppError(403, 'DOCUMENT_DELETE_FORBIDDEN', 'You can only remove documents you uploaded.');
  }
  await EmployeeDocument.deleteOne({ _id: document._id });
  if ((document.storageProvider ?? 'local') === 'cloudinary') await deleteCloudDocument(document.storageKey);
  else await removePrivateFile(privateFilePath(document.storageKey));
  return { id: String(document._id), deleted: true };
}