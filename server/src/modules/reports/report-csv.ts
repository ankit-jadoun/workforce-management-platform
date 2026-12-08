import { reportRows } from './report-rows.js';
import type { ReportData } from './reports.types.js';

function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function createCsvReport(data: ReportData) {
  const rows = [['Area', 'Dimension', 'Metric', 'Value'], ...reportRows(data).map((row) => [row.area, row.dimension, row.metric, row.value])];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}
