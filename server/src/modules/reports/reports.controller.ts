import type { RequestHandler } from 'express';
import { getReportData } from './reports.query.js';
import { createCsvReport } from './report-csv.js';
import { createExcelReport } from './report-excel.js';
import { createPdfReport } from './report-pdf.js';
import { reportExportQuerySchema, reportQuerySchema } from './reports.schemas.js';

export const reportsController: RequestHandler = async (request, response) => {
  const { months } = reportQuerySchema.parse(request.query);
  response.json({ success: true, data: await getReportData(months) });
};

export const exportReportController: RequestHandler = async (request, response) => {
  const { months, format } = reportExportQuerySchema.parse(request.query);
  const data = await getReportData(months);
  const today = data.generatedAt.slice(0, 10);
  const output = format === 'csv' ? createCsvReport(data) : format === 'xlsx' ? createExcelReport(data) : await createPdfReport(data);
  const contentType = format === 'csv' ? 'text/csv; charset=utf-8' : format === 'xlsx'
    ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/pdf';
  response.type(contentType).set({ 'Cache-Control': 'private, no-store', 'Content-Disposition': `attachment; filename="workforce-report-${today}.${format}"` }).send(output);
};
