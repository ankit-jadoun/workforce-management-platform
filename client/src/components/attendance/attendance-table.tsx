import type { AttendanceRow, MonthlyAttendance } from '@/services/attendance-api';

const hours = (value: number) => `${Math.floor(value / 60)}h ${value % 60}m`;

export function AttendanceTable({ rows, timeZone = 'UTC' }: { rows: AttendanceRow[]; timeZone?: string }) {
  return <div className="attendance-table-wrap"><table className="attendance-table"><thead><tr><th>Employee</th><th>Date</th><th>Check in</th><th>Check out</th><th>Hours</th><th>Late</th><th>Early leave</th><th>Status</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.employeeName}</strong><small>{row.employeeCode} · {row.department || 'No department'}</small></td>
      <td>{row.date}</td><td>{row.checkInAt ? new Date(row.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone }) : '—'}</td><td>{row.checkOutAt ? new Date(row.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone }) : '—'}</td><td>{hours(row.workedMinutes)}</td>
      <td>{row.lateMinutes ? `${row.lateMinutes}m` : '—'}</td><td>{row.earlyLeaveMinutes ? `${row.earlyLeaveMinutes}m` : '—'}</td>
      <td><span className={`attendance-status status-${row.status}`}>{row.status.replace('_', ' ')}</span></td></tr>)}</tbody>
  </table>{!rows.length && <p className="attendance-empty-note">No attendance records for this date.</p>}</div>;
}

export function MonthlyAttendanceTable({ rows }: { rows: MonthlyAttendance[] }) {
  return <div className="attendance-table-wrap"><table className="attendance-table monthly-attendance-table"><thead><tr><th>Employee</th><th>Days</th><th>Present</th><th>Late</th><th>Half day</th><th>Absent</th><th>Total hours</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.employeeId}><td><strong>{row.fullName}</strong><small>{row.employeeCode} · {row.department || 'No department'}</small></td>
      <td>{row.days}</td><td>{row.present}</td><td>{row.late}</td><td>{row.halfDay}</td><td>{row.absent}</td><td>{hours(row.workedMinutes)}</td></tr>)}</tbody>
  </table>{!rows.length && <p className="attendance-empty-note">No monthly entries have been recorded yet.</p>}</div>;
}
