import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import { payrollMonthSchema, salaryStructureSchema } from './payroll.schemas.js';
import { myPayrollHistory, getPayrollRun, payrollRunHistory, payrollStructureDirectory, payslipRecord } from './payroll.query.js';
import { generatePayroll, saveSalaryStructure } from './payroll.service.js';
import { buildPayslipPdf } from './payroll.pdf.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;

export const payrollStructureDirectoryController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { employees: await payrollStructureDirectory(actor(request)) } });
};

export const saveSalaryStructureController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await saveSalaryStructure(actor(request), getRouteParam(request.params.employeeId), salaryStructureSchema.parse(request.body)) });
};

export const generatePayrollController: RequestHandler = async (request, response) => {
  const month = payrollMonthSchema.parse(request.body.month);
  response.status(201).json({ success: true, data: await generatePayroll(actor(request), month) });
};

export const payrollRunHistoryController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { runs: await payrollRunHistory(actor(request)) } });
};

export const payrollRunController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await getPayrollRun(actor(request), getRouteParam(request.params.runId)) });
};

export const myPayrollController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await myPayrollHistory(actor(request)) });
};

export const payslipController: RequestHandler = async (request, response) => {
  const record = await payslipRecord(actor(request), getRouteParam(request.params.runId), getRouteParam(request.params.employeeId));
  const pdf = buildPayslipPdf(record.item, record.month);
  response.setHeader('Content-Type', 'application/pdf');
  response.setHeader('Content-Disposition', `attachment; filename="${record.fileName}"`);
  response.setHeader('Content-Length', pdf.length);
  response.send(pdf);
};
