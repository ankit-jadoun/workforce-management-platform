import { access } from 'node:fs/promises';
import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { cloudinaryStorageEnabled } from '../../services/cloudinary-client.js';
import { deleteCloudProfilePhoto, downloadCloudProfilePhoto, uploadCloudProfilePhoto } from '../../services/cloudinary-profile-photo-storage.js';
import { assertCanManageEmployees, assertCanViewEmployee, canManageEmployees } from './employee.access.js';
import { Employee } from './employee.model.js';
import { assertFileSignature, privateFilePath, removePrivateFile } from './employee.files.js';

type PhotoProvider = 'local' | 'cloudinary';

async function requireVisibleProfile(employeeId: string, actor: AuthContext) {
  if (!Types.ObjectId.isValid(employeeId)) return null;
  const employee = await Employee.findById(employeeId)
    .select('+profilePhotoKey +profilePhotoMime +profilePhotoStorageProvider');
  if (!employee || (employee.isDeleted && !canManageEmployees(actor))) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  }
  return employee;
}

async function removePreviousPhoto(key: string, provider: PhotoProvider) {
  try {
    if (provider === 'cloudinary') await deleteCloudProfilePhoto(key);
    else await removePrivateFile(privateFilePath(key));
  } catch (error) {
    console.error('Previous employee profile photo cleanup failed.', error);
  }
}

export async function setEmployeePhoto(employeeId: string, actor: AuthContext, file?: Express.Multer.File) {
  assertCanManageEmployees(actor);
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose a profile photo to upload.');
  let provider: PhotoProvider = 'local';
  let cloudinaryKey = '';
  let saved = false;
  try {
    const employee = await requireVisibleProfile(employeeId, actor);
    if (!employee || employee.isDeleted) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
    await assertFileSignature(file.path, file.mimetype);
    const previousKey = employee.profilePhotoKey;
    const previousProvider = employee.profilePhotoStorageProvider ?? 'local';
    let storageKey = file.filename;
    if (cloudinaryStorageEnabled()) {
      provider = 'cloudinary';
      storageKey = await uploadCloudProfilePhoto(file.path, employeeId);
      cloudinaryKey = storageKey;
    }
    employee.profilePhotoKey = storageKey;
    employee.profilePhotoStorageProvider = provider;
    employee.profilePhotoMime = file.mimetype;
    employee.updatedBy = new Types.ObjectId(actor.userId);
    await employee.save();
    saved = true;
    cloudinaryKey = '';
    if (previousKey) await removePreviousPhoto(previousKey, previousProvider);
    return { photoUrl: '/employees/' + employeeId + '/photo' };
  } catch (error) {
    if (cloudinaryKey && !saved) await deleteCloudProfilePhoto(cloudinaryKey);
    throw error;
  } finally {
    if (!saved || provider === 'cloudinary') await removePrivateFile(file.path);
  }
}

export async function employeePhotoFile(employeeId: string, actor: AuthContext) {
  const employee = await requireVisibleProfile(employeeId, actor);
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  await assertCanViewEmployee(actor, employee);
  if (!employee.profilePhotoKey || !employee.profilePhotoMime) {
    throw new AppError(404, 'PHOTO_NOT_FOUND', 'Profile photo not found.');
  }
  const provider = employee.profilePhotoStorageProvider ?? 'local';
  if (provider === 'cloudinary') {
    return {
      buffer: await downloadCloudProfilePhoto(employee.profilePhotoKey, employee.profilePhotoMime),
      mimeType: employee.profilePhotoMime,
    };
  }
  const path = privateFilePath(employee.profilePhotoKey);
  await access(path).catch(() => { throw new AppError(404, 'PHOTO_NOT_FOUND', 'Profile photo not found.'); });
  return { path, mimeType: employee.profilePhotoMime };
}

