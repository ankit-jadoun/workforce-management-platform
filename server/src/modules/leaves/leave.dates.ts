const dayMilliseconds = 86_400_000;

export function inclusiveCalendarDays(startDate: string, endDate: string) {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const end = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.round((end - start) / dayMilliseconds) + 1;
}
