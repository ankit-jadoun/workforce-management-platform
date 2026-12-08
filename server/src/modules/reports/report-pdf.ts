import PDFDocument from 'pdfkit';
import { reportRows } from './report-rows.js';
import type { ReportData } from './reports.types.js';

export function createPdfReport(data: ReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: 'A4', margin: 46, info: { Title: 'Workforce analytics report', Author: 'Workforce platform' } });
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.fillColor('#252944').fontSize(20).text('Workforce analytics');
    document.moveDown(0.35).fillColor('#74778b').fontSize(9).text(`Period: ${data.period.startMonth} – ${data.period.endMonth}    Generated: ${data.generatedAt.slice(0, 10)}`);
    document.moveDown(1).fillColor('#252944').fontSize(13).text('Summary');
    Object.entries(data.summary).forEach(([key, value]) => document.fontSize(9).fillColor('#51556b').text(`${key.replaceAll(/([A-Z])/g, ' $1')}: ${value}`));
    document.moveDown(1).fontSize(13).fillColor('#252944').text('Report details');
    document.moveDown(0.4);
    reportRows(data).forEach((row) => {
      if (document.y > 750) document.addPage();
      const y = document.y;
      document.fontSize(8).fillColor('#42465c').text(`${row.area}  ·  ${row.dimension}  ·  ${row.metric}`, 46, y, { width: 410, lineBreak: false });
      document.fillColor('#252944').text(String(row.value), 465, y, { width: 84, align: 'right', lineBreak: false });
      document.y = y + 16;
      document.moveDown(0.25).strokeColor('#ececf2').moveTo(46, document.y).lineTo(549, document.y).stroke();
      document.moveDown(0.3);
    });
    document.end();
  });
}
