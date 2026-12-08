import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import {
  assignmentSchema, createDepartmentSchema, createDesignationSchema,
  updateDepartmentSchema, updateDesignationSchema,
} from './department.schemas.js';
import { getDepartmentDetails, listDepartments } from './department.query.js';
import {
  archiveDepartment, archiveDesignation, assignEmployee, createDepartment, createDesignation,
  unassignEmployee, updateDepartment, updateDesignation,
} from './department.service.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;
const departmentId = (request: Request) => getRouteParam(request.params.departmentId);
const designationId = (request: Request) => getRouteParam(request.params.designationId);

export const listDepartmentsController: RequestHandler = async (_request, response) => {
  response.json({ success: true, data: { departments: await listDepartments() } });
};

export const departmentDetailController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await getDepartmentDetails(departmentId(request)) });
};

export const createDepartmentController: RequestHandler = async (request, response) => {
  const departments = await createDepartment(actor(request), createDepartmentSchema.parse(request.body));
  response.status(201).json({ success: true, data: { departments } });
};

export const updateDepartmentController: RequestHandler = async (request, response) => {
  const result = await updateDepartment(actor(request), departmentId(request), updateDepartmentSchema.parse(request.body));
  response.json({ success: true, data: result });
};

export const archiveDepartmentController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await archiveDepartment(actor(request), departmentId(request)) });
};

export const createDesignationController: RequestHandler = async (request, response) => {
  const result = await createDesignation(actor(request), departmentId(request), createDesignationSchema.parse(request.body));
  response.status(201).json({ success: true, data: result });
};

export const updateDesignationController: RequestHandler = async (request, response) => {
  const result = await updateDesignation(
    actor(request), departmentId(request), designationId(request), updateDesignationSchema.parse(request.body),
  );
  response.json({ success: true, data: result });
};

export const archiveDesignationController: RequestHandler = async (request, response) => {
  const result = await archiveDesignation(actor(request), departmentId(request), designationId(request));
  response.json({ success: true, data: result });
};

export const assignEmployeeController: RequestHandler = async (request, response) => {
  const result = await assignEmployee(actor(request), departmentId(request), assignmentSchema.parse(request.body));
  response.json({ success: true, data: result });
};

export const unassignEmployeeController: RequestHandler = async (request, response) => {
  const result = await unassignEmployee(actor(request), departmentId(request), getRouteParam(request.params.employeeId));
  response.json({ success: true, data: result });
};

