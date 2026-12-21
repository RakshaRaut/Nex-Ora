/** Local-date helpers for the employee portal. All ISO dates are YYYY-MM-DD. */

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function fromISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00`);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = fromISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function addMonths(iso: string, months: number): string {
  const date = fromISODate(iso);
  date.setMonth(date.getMonth() + months);
  return toISODate(date);
}

export function isWeekend(iso: string): boolean {
  const day = fromISODate(iso).getDay();
  return day === 0 || day === 6;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function monthLabel(iso: string): string {
  return fromISODate(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function countWorkingDays(start: string, end: string, holidays: Set<string> = new Set()): number {
  if (!start || !end || end < start) return 0;
  let count = 0;
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 1000) {
    if (!isWeekend(cursor) && !holidays.has(cursor)) count += 1;
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return count;
}

/** All ISO dates of the month that contains `iso`. */
export function monthDates(iso: string): string[] {
  const date = fromISODate(iso);
  const year = date.getFullYear();
  const month = date.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: days }, (_, index) => toISODate(new Date(year, month, index + 1)));
}

/** Monday-first calendar grid for the month that contains `iso` (42 cells). */
export function calendarGrid(iso: string): { date: string; inMonth: boolean }[] {
  const date = fromISODate(iso);
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, index) => {
    const cell = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return { date: toISODate(cell), inMonth: cell.getMonth() === month };
  });
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  const [hours, minutes] = value.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function formatDateLong(iso: string): string {
  const date = fromISODate(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateShort(iso: string): string {
  const date = fromISODate(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDayMonth(iso: string): string {
  const date = fromISODate(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
}

export function relativeDay(iso: string, today = todayISO()): string {
  if (iso === today) return 'Today';
  if (iso === addDays(today, 1)) return 'Tomorrow';
  if (iso === addDays(today, -1)) return 'Yesterday';
  return formatDayMonth(iso);
}

export function currentMonthRange(today = todayISO()): { start: string; end: string } {
  return { start: `${monthKey(today)}-01`, end: addDays(addMonths(`${monthKey(today)}-01`, 1), -1) };
}

export function hoursBetween(checkIn: string, checkOut: string): number {
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const diff = outH * 60 + outM - (inH * 60 + inM);
  if (diff <= 0) return 0;
  return Math.round((diff / 60) * 100) / 100;
}

export function nowTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
