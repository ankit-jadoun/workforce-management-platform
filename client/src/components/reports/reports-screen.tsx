'use client';

import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert } from '@/components/auth/auth-alert';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { roleAllowsEmployeeManagement } from '@/services/employee-api';
import { exportReport, getReports, type ReportData } from '@/services/reports-api';
import { ReportChart, type ChartRow } from './report-chart';

type ExportFormat = 'csv' | 'xlsx' | 'pdf';
const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export function ReportsScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<ReportData | null>(null);
  const [months, setMonths] = useState(6);
  const [busy, setBusy] = useState<ExportFormat | ''>('');
  const [error, setError] = useState('');
  const canManage = user ? roleAllowsEmployeeManagement(user.role) : false;

  useEffect(() => {
    if (!user || !canManage) return;
    let current = true;
    getReports(months).then((result) => { if (current) { setData(result); setError(''); } })
      .catch((reason: unknown) => { if (current) setError(reason instanceof Error ? reason.message : 'Could not load workforce reports.'); });
    return () => { current = false; };
  }, [user, canManage, months]);

  if (!user) return null;
  async function download(format: ExportFormat) {
    setBusy(format); setError('');
    try {
      const blob = await exportReport(format, months);
      const url = URL.createObjectURL(blob); const link = document.createElement('a');
      link.href = url; link.download = `workforce-report.${format}`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) { setError(reason instanceof Error ? reason.message : `Could not export ${format.toUpperCase()}.`); }
    finally { setBusy(''); }
  }

  const chartRows = <T extends { name: string }>(items: T[], value: (item: T) => number): ChartRow[] => items.map((item) => ({ label: item.name, value: value(item) }));
  return <DashboardShell name={user.fullName} role={user.role} sectionTitle="Reports">
    <section className="employee-page-heading"><div><span className="dashboard-eyebrow"><i /> PEOPLE ANALYTICS</span><h1>Reports</h1><p>Workforce trends across people, attendance, pay, and hiring.</p></div></section>
    {!canManage && <AuthAlert kind="error">Reports are available to HR Managers and Super Admins.</AuthAlert>}
    {error && <AuthAlert kind="error">{error}</AuthAlert>}
    {canManage && <>
      <section className="reports-toolbar"><label><span>Reporting window</span><select value={months} onChange={(event) => setMonths(Number(event.target.value))}><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option></select></label>
        <div aria-label="Export report" className="reports-export-actions">
          <button type="button" onClick={() => void download('csv')} disabled={Boolean(busy)}><Download size={14} />{busy === 'csv' ? 'Preparing…' : 'CSV'}</button>
          <button type="button" onClick={() => void download('xlsx')} disabled={Boolean(busy)}><FileSpreadsheet size={14} />{busy === 'xlsx' ? 'Preparing…' : 'Excel'}</button>
          <button type="button" onClick={() => void download('pdf')} disabled={Boolean(busy)}><FileText size={14} />{busy === 'pdf' ? 'Preparing…' : 'PDF'}</button>
        </div>
      </section>
      {!data ? <div className="dashboard-loading" role="status">Loading workforce reports…</div> : <ReportDashboard data={data} chartRows={chartRows} />}
    </>}
  </DashboardShell>;
}

function ReportDashboard({ data, chartRows }: { data: ReportData; chartRows: <T extends { name: string }>(items: T[], value: (item: T) => number) => ChartRow[] }) {
  const attendance = data.attendance.map((item) => ({ label: monthLabel(item.month), value: item.attended, detail: `${item.late} late` }));
  const hiring = data.hiring.map((item) => ({ label: monthLabel(item.month), value: item.hires }));
  const payroll = data.payroll.map((item) => ({ label: `${monthLabel(item.month)} · ${item.currency}`, value: item.net }));
  return <>
    <div className="reports-summary-grid">
      <ReportSummary label="Employees" value={data.summary.employees} detail={`${data.summary.activeEmployees} active`} />
      <ReportSummary label="Attendance records" value={data.summary.attendanceRecords} detail={`${data.summary.lateRecords} late`} />
      <ReportSummary label="Approved leave days" value={data.summary.approvedLeaveDays} detail={`${data.period.year} year to date`} />
      <ReportSummary label="Net payroll" value={data.payrollTotals.length ? data.payrollTotals.map((item) => `${item.currency} ${new Intl.NumberFormat('en-IN').format(item.net)}`).join(' · ') : '—'} detail={`${data.period.startMonth} – ${data.period.endMonth}`} />
    </div>
    <div className="reports-chart-grid">
      <ReportChart title="Headcount by department" rows={data.departments.map((item) => ({ label: item.name, value: item.headcount }))} />
      <ReportChart title="Employees by status" rows={chartRows(data.employmentStatuses, (item) => item.count)} color="#71ad8a" />
      <ReportChart title="Attendance by month" rows={attendance} color="#71ad8a" />
      <ReportChart title="New hires" rows={hiring} color="#e29b76" />
      <ReportChart title="Net payroll by month" rows={payroll} color="#7b78e9" />
      <ReportChart title="Recruitment pipeline" rows={data.recruitment.map((item) => ({ label: item.stage, value: item.applications }))} color="#d9a945" />
      <ReportChart title="Approved leave days by type" rows={data.leaveTypes.map((item) => ({ label: item.name, value: item.approvedDays }))} color="#d98a7b" />
    </div>
    <p className="reports-generated">Generated {new Date(data.generatedAt).toLocaleString()}</p>
  </>;
}

function ReportSummary({ label, value, detail }: { label: string; value: number | string; detail: string }) {
  const formatted = typeof value === 'number' ? new Intl.NumberFormat('en-IN').format(value) : value;
  return <article><small>{label}</small><strong>{formatted}</strong><span>{detail}</span></article>;
}
