import type { LeaveCalendarEvent } from '@/services/leave-api';
import { leaveTypeLabels } from './leave-labels';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function eventDays(event: LeaveCalendarEvent, month: string) {
  const start = event.startDate < `${month}-01` ? `${month}-01` : event.startDate;
  const monthEnd = new Date(`${month}-01T00:00:00.000Z`);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  const end = event.endDate > monthEnd.toISOString().slice(0, 10) ? monthEnd.toISOString().slice(0, 10) : event.endDate;
  const dates: string[] = [];
  for (let date = new Date(`${start}T00:00:00.000Z`); date <= new Date(`${end}T00:00:00.000Z`); date.setUTCDate(date.getUTCDate() + 1)) {
    dates.push(date.toISOString().slice(0, 10));
  }
  return dates;
}

export function LeaveCalendar({ month, events }: { month: string; events: LeaveCalendarEvent[] }) {
  const [year, monthNumber] = month.split('-').map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  while (days.length % 7) days.push(null);
  const byDate = new Map<string, LeaveCalendarEvent[]>();
  events.forEach((event) => eventDays(event, month).forEach((date) => byDate.set(date, [...(byDate.get(date) ?? []), event])));
  const title = new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return <section className="leave-panel leave-calendar-panel">
    <header className="leave-panel-heading"><div><span className="leave-kicker">TEAM PLANNER</span><h2>{title}</h2></div>
      <span className="leave-count-chip">{events.length} approved</span></header>
    <div className="leave-calendar-grid" role="grid" aria-label={`Approved leave for ${title}`}>
      {weekdays.map((day) => <div className="leave-calendar-weekday" role="columnheader" key={day}>{day}</div>)}
      {days.map((day, index) => {
        const date = day ? `${month}-${String(day).padStart(2, '0')}` : '';
        return <div className={`leave-calendar-day${day ? '' : ' blank'}`} role="gridcell" key={`${day ?? 'blank'}-${index}`}>
          {day && <><span className="leave-calendar-number">{day}</span>{(byDate.get(date) ?? []).slice(0, 2).map((event) =>
            <span className="leave-calendar-event" title={`${event.employeeName} · ${leaveTypeLabels[event.leaveType]}`} key={`${event.id}-${date}`}>{event.employeeName.split(' ')[0]}</span>)}
            {(byDate.get(date)?.length ?? 0) > 2 && <small>+{(byDate.get(date)?.length ?? 0) - 2} more</small>}</>}
        </div>;
      })}
    </div>
    {!events.length && <p className="leave-calendar-empty">No approved leave is scheduled this month.</p>}
  </section>;
}
