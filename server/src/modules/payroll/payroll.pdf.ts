type PayslipItem = {
  employeeCode: string; employeeName: string; department: string; basicSalary: number; currency: string;
  components: { name: string; kind: 'earning' | 'deduction'; amount: number }[];
  grossSalary: number; deductions: number; netSalary: number;
};

function clean(text: string) {
  return text.replace(/[^\x20-\x7e]/g, '?').replace(/[()\\]/g, '\\$&').slice(0, 100);
}

export function buildPayslipPdf(item: PayslipItem, month: string) {
  const labels = [
    'WORKFORCE / STUDIO', `PAYSLIP  ${month}`, `Employee: ${item.employeeName}`,
    `Employee ID: ${item.employeeCode}`, `Department: ${item.department || 'Not assigned'}`,
    `Basic salary: ${item.currency} ${item.basicSalary.toFixed(2)}`, 'COMPONENTS',
    ...item.components.map((part) => `${part.kind === 'earning' ? 'Earning' : 'Deduction'}: ${part.name}  ${item.currency} ${part.amount.toFixed(2)}`),
    `Gross salary: ${item.currency} ${item.grossSalary.toFixed(2)}`,
    `Total deductions: ${item.currency} ${item.deductions.toFixed(2)}`,
    `NET PAY: ${item.currency} ${item.netSalary.toFixed(2)}`,
  ];
  const commands = labels.map((line, index) => {
    const size = index === 0 ? 19 : index === labels.length - 1 ? 17 : 11;
    const y = 790 - index * 23;
    return `BT /F1 ${size} Tf 50 ${y} Td (${clean(line)}) Tj ET`;
  }).join('\n');
  const stream = `${commands}\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
}
