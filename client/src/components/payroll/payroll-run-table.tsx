'use client';

import { Download } from 'lucide-react';
import { formatMoney } from './payroll-format';
import type { PayrollItem } from '@/services/payroll-api';

export function PayrollRunTable({ items, onDownload }: {
  items: PayrollItem[]; onDownload: (item: PayrollItem) => Promise<void>;
}) {
  return <div className="payroll-table-wrap"><table className="payroll-table"><thead><tr>
    <th>Employee</th><th>Basic</th><th>Gross</th><th>Deductions</th><th>Net pay</th><th>Payslip</th>
  </tr></thead><tbody>{items.map((item) => <tr key={item.employeeId}>
    <td><strong>{item.employeeName}</strong><small>{item.employeeCode}</small></td>
    <td>{formatMoney(item.basicSalary, item.currency)}</td><td>{formatMoney(item.grossSalary, item.currency)}</td>
    <td>{formatMoney(item.deductions, item.currency)}</td><td><strong>{formatMoney(item.netSalary, item.currency)}</strong></td>
    <td><button className="payroll-icon-button" type="button" aria-label={`Download ${item.employeeName} payslip`} onClick={() => void onDownload(item)}><Download size={14} /></button></td>
  </tr>)}</tbody></table></div>;
}
