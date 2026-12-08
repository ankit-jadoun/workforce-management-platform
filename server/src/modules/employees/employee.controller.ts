import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { getRouteParam } from '../../utils/route-param.js';
import { employeeListSchema, createEmployeeSchema, updateEmployeeSchema, employeeStatusSchema } from './employee.schemas.js';
import { archiveEmployee, createEmployee, restoreEmployee, setEmployeeEmploymentStatus, updateEmployee } from './employee.service.js';
import { employeeManagerOptions, getEmployee, getMyEmployee, listEmployees } from './employee.query.js';
import { exportEmployeesCsv } from './employee.csv.js';
import { addEmployeeDocument, deleteEmployeeDocument, employeeDocumentFile, listEmployeeDocuments } from './employee-document.service.js';
import { employeePhotoFile, setEmployeePhoto } from './employee-photo.service.js';
import { documentListSchema, documentUploadSchema } from './employee-document.schemas.js';
import { listDocuments } from './employee-document.query.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;
const employeeId = (request: Request) => getRouteParam(request.params.employeeId);
const documentId = (request: Request) => getRouteParam(request.params.documentId);

export const listDocumentsController: RequestHandler = async (request, response) => {
  const query = documentListSchema.parse(request.query);
  response.json({ success: true, data: await listDocuments(actor(request), query) });
};

export const listEmployeesController: RequestHandler = async (request, response) => {
  const query = employeeListSchema.parse(request.query);
  response.json({ success: true, data: await listEmployees(actor(request), query) });
};

export const createEmployeeController: RequestHandler = async (request, response) => {
  const input = createEmployeeSchema.parse(request.body);
  const employee = await createEmployee(actor(request), input);
  response.status(201).json({ success: true, data: { employee } });
};

export const updateEmployeeController: RequestHandler = async (request, response) => {
  const input = updateEmployeeSchema.parse(request.body);
  const employee = await updateEmployee(actor(request), employeeId(request), input);
  response.json({ success: true, data: { employee } });
};

export const employeeStatusController: RequestHandler = async (request, response) => {
  const { employmentStatus } = employeeStatusSchema.parse(request.body);
  const employee = await setEmployeeEmploymentStatus(actor(request), employeeId(request), employmentStatus);
  response.json({ success: true, data: { employee } });
};

export const archiveEmployeeController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await archiveEmployee(actor(request), employeeId(request)) });
};

export const restoreEmployeeController: RequestHandler = async (request, response) => {
  const employee = await restoreEmployee(actor(request), employeeId(request));
  response.json({ success: true, data: { employee } });
};

export const employeeDetailController: RequestHandler = async (request, response) => {
  const result = await getEmployee(employeeId(request), actor(request), request.query.includeArchived === 'true');
  if (!result) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  response.json({ success: true, data: result });
};

export const myEmployeeController: RequestHandler = async (request, response) => {
  const employee = await getMyEmployee(actor(request));
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'No employee profile is linked to your account yet.');
  response.json({ success: true, data: { employee } });
};

export const employeeManagerOptionsController: RequestHandler = async (request, response) => {
  const managers = await employeeManagerOptions(actor(request));
  response.json({ success: true, data: { managers } });
};

export const exportEmployeesController: RequestHandler = async (request, response) => {
  const query = employeeListSchema.parse(request.query);
  const csv = await exportEmployeesCsv(actor(request), query);
  response.type('text/csv').set('Content-Disposition', `attachment; filename="employees-${new Date().toISOString().slice(0, 10)}.csv"`).send(csv);
};

export const employeeDocumentsController: RequestHandler = async (request, response) => {
  const documents = await listEmployeeDocuments(employeeId(request), actor(request));
  response.json({ success: true, data: { documents } });
};

export const uploadEmployeeDocumentController: RequestHandler = async (request, response) => {
  const { category } = documentUploadSchema.parse(request.body ?? {});
  const document = await addEmployeeDocument(employeeId(request), actor(request), request.file, category);
  response.status(201).json({ success: true, data: { document } });
};

export const deleteEmployeeDocumentController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await deleteEmployeeDocument(employeeId(request), documentId(request), actor(request)) });
};

export const downloadEmployeeDocumentController: RequestHandler = async (request, response, next) => {
  const file = await employeeDocumentFile(employeeId(request), documentId(request), actor(request));
  response.type(file.mimeType).set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  if ('buffer' in file) response.attachment(file.name).send(file.buffer);
  else response.download(file.path, file.name, (error) => { if (error) next(error); });
};

export const uploadEmployeePhotoController: RequestHandler = async (request, response) => {
  const result = await setEmployeePhoto(employeeId(request), actor(request), request.file);
  response.status(201).json({ success: true, data: result });
};

export const employeePhotoController: RequestHandler = async (request, response, next) => {
  const file = await employeePhotoFile(employeeId(request), actor(request));
  response.type(file.mimeType).set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin' });
  if ('buffer' in file) { response.send(file.buffer); return; }
  response.sendFile(file.path, (error) => { if (error) next(error); });
};
