import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { Application } from './application.model.js';
import { Candidate } from './candidate.model.js';
import { JobOpening } from './job-opening.model.js';
import { Employee } from '../employees/employee.model.js';
import { createEmployee } from '../employees/employee.service.js';
import { Department } from '../departments/department.model.js';
import { Designation } from '../departments/designation.model.js';
import type { createApplicationSchema, updateApplicationSchema } from './recruitment.schemas.js';
import type { hiredEmployeeProfileSchema } from './recruitment.schemas.js';
import type { z } from 'zod';

type NewApplication = z.infer<typeof createApplicationSchema>;
type ApplicationUpdate = z.infer<typeof updateApplicationSchema>;
type HiredEmployeeProfile = z.infer<typeof hiredEmployeeProfileSchema>;

export async function createApplication(actor: AuthContext, input: NewApplication) {
  const job = await JobOpening.findOne({ _id: input.jobId, status: 'open' }).select('_id');
  if (!job) throw new AppError(404, 'OPEN_JOB_NOT_FOUND', 'Choose an open job opening.');
  let candidate = await Candidate.findOne({ email: input.candidate.email }).select('_id');
  if (!candidate) {
    try { candidate = await Candidate.create({ ...input.candidate, createdBy: actor.userId }); }
    catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        candidate = await Candidate.findOne({ email: input.candidate.email }).select('_id');
      } else throw error;
    }
  }
  if (!candidate) throw new AppError(409, 'CANDIDATE_CONFLICT', 'The candidate could not be saved.');
  try {
    const application = await Application.create({ candidateId: candidate._id, jobId: job._id, source: input.source, notes: input.notes, createdBy: actor.userId, updatedBy: actor.userId });
    return { id: String(application._id), status: application.status };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      throw new AppError(409, 'APPLICATION_EXISTS', 'This candidate already applied for the selected opening.');
    }
    throw error;
  }
}

export async function updateApplication(actor: AuthContext, applicationId: string, input: ApplicationUpdate) {
  if (!Types.ObjectId.isValid(applicationId)) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
  const application = await Application.findById(applicationId);
  if (!application) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
  Object.assign(application, input, { updatedBy: actor.userId });
  await application.save();
  return { id: String(application._id), status: application.status, updatedAt: application.updatedAt };
}

export async function createHiredEmployeeProfile(actor: AuthContext, applicationId: string, input: HiredEmployeeProfile) {
  if (!Types.ObjectId.isValid(applicationId)) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
  const application = await Application.findById(applicationId);
  if (!application) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');

  const linkedProfile = await Employee.findOne({ recruitmentApplicationId: application._id }).select('_id employeeId fullName').lean();
  if (linkedProfile) {
    if (!application.employeeId) { application.employeeId = linkedProfile._id; application.updatedBy = new Types.ObjectId(actor.userId); await application.save(); }
    return { id: String(linkedProfile._id), employeeId: linkedProfile.employeeId, fullName: linkedProfile.fullName };
  }
  if (application.employeeId) throw new AppError(409, 'EMPLOYEE_PROFILE_UNAVAILABLE', 'This application is already linked to an employee profile.');
  if (application.status !== 'hired') throw new AppError(409, 'CANDIDATE_NOT_HIRED', 'Move this candidate to Hired before creating an employee profile.');

  const [candidate, department] = await Promise.all([
    Candidate.findById(application.candidateId).select('fullName email phone').lean(),
    Department.findOne({ _id: input.departmentId, isDeleted: false, isActive: true }).lean(),
  ]);
  if (!candidate) throw new AppError(404, 'CANDIDATE_NOT_FOUND', 'Candidate record not found.');
  if (!department) throw new AppError(400, 'DEPARTMENT_INVALID', 'Choose an active department.');
  const designation = await Designation.findOne({ _id: input.designationId, departmentId: department._id, isDeleted: false }).lean();
  if (!designation) throw new AppError(400, 'DESIGNATION_INVALID', 'Choose a designation from the selected department.');
  if (await Employee.exists({ email: input.email })) throw new AppError(409, 'EMPLOYEE_EMAIL_EXISTS', 'An employee profile already uses this email.');

  try {
    const employee = await createEmployee(actor, {
      ...input, department: department.name, designation: designation.name,
      departmentId: String(department._id), designationId: String(designation._id),
      recruitmentApplicationId: String(application._id), employmentStatus: 'active',
    });
    if (!employee) throw new AppError(500, 'EMPLOYEE_PROFILE_FAILED', 'The employee profile could not be created.');
    application.employeeId = new Types.ObjectId(employee.id);
    application.updatedBy = new Types.ObjectId(actor.userId);
    await application.save();
    return { id: employee.id, employeeId: employee.employeeId, fullName: employee.fullName };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      const created = await Employee.findOne({ recruitmentApplicationId: application._id }).select('_id employeeId fullName').lean();
      if (created) {
        application.employeeId = created._id; application.updatedBy = new Types.ObjectId(actor.userId); await application.save();
        return { id: String(created._id), employeeId: created.employeeId, fullName: created.fullName };
      }
      throw new AppError(409, 'EMPLOYEE_EMAIL_EXISTS', 'An employee profile already uses this email.');
    }
    throw error;
  }
}
