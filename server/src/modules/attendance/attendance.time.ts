import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};

export function dateKeyAt(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: env.ATTENDANCE_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  return `${parts.find((part) => part.type === 'year')?.value}-${parts.find((part) => part.type === 'month')?.value}-${parts.find((part) => part.type === 'day')?.value}`;
}

export function nextDateKey(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function attendanceLocalInstant(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new AppError(400, 'TIME_INVALID', 'Enter a valid local date and time.');
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let candidate = new Date(localAsUtc);
  for (let index = 0; index < 4; index += 1) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: env.ATTENDANCE_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(candidate);
    const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
    const localFieldsAsUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'));
    candidate = new Date(localAsUtc - (localFieldsAsUtc - candidate.getTime()));
  }
  const key = `${match[1]}-${match[2]}-${match[3]}`;
  if (dateKeyAt(candidate) !== key || localMinutes(candidate) !== hour * 60 + minute) {
    throw new AppError(400, 'TIME_INVALID', 'That local time does not exist in the configured time zone.');
  }
  return candidate;
}

export function isShiftEnded(dateKey: string, now = new Date()) {
  const start = minutes(env.ATTENDANCE_SHIFT_START);
  const end = minutes(env.ATTENDANCE_SHIFT_END);
  const expectedEndDate = end <= start ? nextDateKey(dateKey) : dateKey;
  const currentDate = dateKeyAt(now);
  if (currentDate > expectedEndDate) return true;
  if (currentDate < expectedEndDate) return false;
  return localMinutes(now) >= end;
}

function localMinutes(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: env.ATTENDANCE_TIMEZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return minutes(`${parts.find((part) => part.type === 'hour')?.value}:${parts.find((part) => part.type === 'minute')?.value}`);
}

export function workMetrics(dateKey: string, checkInAt: Date, checkOutAt: Date) {
  const start = minutes(env.ATTENDANCE_SHIFT_START);
  const end = minutes(env.ATTENDANCE_SHIFT_END);
  const overnight = end <= start;
  const lateMinutes = lateMinutesAt(checkInAt);
  const checkoutDay = dateKeyAt(checkOutAt);
  const expectedEnd = overnight && checkoutDay === dateKey ? end + 1440 : end;
  const expectedCheckoutDay = overnight ? [dateKey, nextDateKey(dateKey)] : [dateKey];
  const earlyLeaveMinutes = expectedCheckoutDay.includes(checkoutDay)
    ? Math.max(0, expectedEnd - localMinutes(checkOutAt)) : 0;
  const workedMinutes = Math.max(0, Math.floor((checkOutAt.getTime() - checkInAt.getTime()) / 60_000));
  const status = workedMinutes < env.ATTENDANCE_HALF_DAY_MINUTES ? 'half_day' : lateMinutes ? 'late' : 'present';
  return { workedMinutes, lateMinutes, earlyLeaveMinutes, status };
}

export function lateMinutesAt(checkInAt: Date) {
  return Math.max(0, localMinutes(checkInAt) - minutes(env.ATTENDANCE_SHIFT_START) - env.ATTENDANCE_GRACE_MINUTES);
}
