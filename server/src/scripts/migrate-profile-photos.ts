import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { cloudinaryStorageEnabled } from '../services/cloudinary-client.js';
import { deleteCloudProfilePhoto, uploadCloudProfilePhoto } from '../services/cloudinary-profile-photo-storage.js';
import { Employee } from '../modules/employees/employee.model.js';
import { assertFileSignature, privateFilePath, removePrivateFile } from '../modules/employees/employee.files.js';

async function migrateLocalProfilePhotos() {
  if (!cloudinaryStorageEnabled()) throw new Error('Set all Cloudinary credentials before migrating profile photos.');
  await connectDatabase();
  let migrated = 0;
  let skipped = 0;
  let failed = 0;
  const cursor = Employee.find({ profilePhotoKey: { $exists: true, $ne: null } })
    .select('+profilePhotoKey +profilePhotoMime +profilePhotoStorageProvider').cursor();

  for await (const employee of cursor) {
    const key = employee.profilePhotoKey;
    const mimeType = employee.profilePhotoMime;
    if (!key || !mimeType || employee.profilePhotoStorageProvider === 'cloudinary') {
      skipped += 1;
      continue;
    }
    let newKey = '';
    try {
      const path = privateFilePath(key);
      await assertFileSignature(path, mimeType);
      newKey = await uploadCloudProfilePhoto(path, String(employee._id));
      employee.profilePhotoKey = newKey;
      employee.profilePhotoStorageProvider = 'cloudinary';
      await employee.save();
      newKey = '';
      await removePrivateFile(path);
      migrated += 1;
    } catch (error) {
      if (newKey) await deleteCloudProfilePhoto(newKey);
      failed += 1;
      console.error('Profile photo migration failed for employee ' + employee.employeeId + '.', error);
    }
  }
  console.info('Profile photo migration complete: ' + migrated + ' migrated, ' + skipped + ' skipped, ' + failed + ' failed.');
  if (failed) process.exitCode = 1;
}

migrateLocalProfilePhotos()
  .catch((error: unknown) => {
    console.error('Unable to migrate employee profile photos:', error);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.disconnect());
