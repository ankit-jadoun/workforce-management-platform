import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { canManageEmployees } from './employee.access.js';
import { Employee } from './employee.model.js';
import { EmployeeDocument } from './employee-document.model.js';
import type { documentListSchema } from './employee-document.schemas.js';
import type { z } from 'zod';

type Query = z.infer<typeof documentListSchema>;

export async function listDocuments(actor: AuthContext, query: Query) {
  const filter: Record<string, unknown> = {};
  if (canManageEmployees(actor)) {
    if (query.employeeId) {
      if (!Types.ObjectId.isValid(query.employeeId)) throw new AppError(400, 'INVALID_EMPLOYEE_ID', 'Choose a valid employee.');
      filter.employeeId = query.employeeId;
    }
  } else {
    const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
    if (!own) return { documents: [], pagination: { page: query.page, pageSize: query.pageSize, total: 0, totalPages: 0 } };
    filter.employeeId = own._id;
  }
  if (query.category) filter.category = query.category;

  const [records, total] = await Promise.all([
    EmployeeDocument.find(filter).sort({ createdAt: -1 }).skip((query.page - 1) * query.pageSize).limit(query.pageSize).lean(),
    EmployeeDocument.countDocuments(filter),
  ]);
  const employees = await Employee.find({ _id: { $in: records.map((item) => item.employeeId) } }).select('fullName employeeId').lean();
  const employeesById = new Map(employees.map((item) => [String(item._id), item]));
  return {
    documents: records.map((item) => {
      const owner = employeesById.get(String(item.employeeId));
      return {
        id: String(item._id), employeeId: String(item.employeeId), employeeName: owner?.fullName ?? 'Archived employee',
        employeeNumber: owner?.employeeId ?? '', name: item.originalName, category: item.category ?? 'other',
        mimeType: item.mimeType, size: item.size, uploadedAt: item.createdAt,
        downloadUrl: `/employees/${item.employeeId}/documents/${item._id}`,
        canDelete: canManageEmployees(actor) || String(item.uploadedBy) === actor.userId,
      };
    }),
    pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) },
  };
}
