import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, Select } from '@/components/ui/primitives';
import { useCalendarEvents } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { PageSkeleton, QueryError } from '../components/shared';
import {
  addMonths,
  calendarGrid,
  formatDateLong,
  formatTime,
  monthLabel,
  todayISO,
} from '../lib/dates';
import type { CalendarEventType, EmployeeCalendarEvent } from '../types';

const TYPE_COLORS: Record<CalendarEventType, { dot: string; badge: 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
  holiday: { dot: 'bg-accent', badge: 'accent' },
  leave: { dot: 'bg-info', badge: 'info' },
  task: { dot: 'bg-warning', badge: 'warning' },
  meeting: { dot: 'bg-success', badge: 'success' },
  training: { dot: 'bg-info', badge: 'info' },
  deadline: { dot: 'bg-danger', badge: 'danger' },
  personal: { dot: 'bg-muted', badge: 'neutral' },
};

const EVENT_TYPES: CalendarEventType[] = ['holiday', 'leave', 'task', 'meeting', 'training', 'deadline', 'personal'];

function eventOnDate(event: EmployeeCalendarEvent, date: string): boolean {
  const end = event.endDate ?? event.date;
  return event.date <= date && date <= end;
}

export function EmployeeCalendarPage() {
  const events = useCalendarEvents();
  const today = todayISO();
  const [cursor, setCursor] = useState(today);
  const [selectedDate, setSelectedDate] = useState(today);
  const [typeFilter, setTypeFilter] = useState<CalendarEventType | 'All'>('All');

  const filtered = useMemo(() => {
    const all = events.data ?? [];
    return typeFilter === 'All' ? all : all.filter((event) => event.type === typeFilter);
  }, [events.data, typeFilter]);

  const grid = useMemo(() => calendarGrid(cursor), [cursor]);

  const selectedEvents = useMemo(
    () => filtered.filter((event) => eventOnDate(event, selectedDate)).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '')),
    [filtered, selectedDate],
  );

  const upcoming = useMemo(
    () => filtered.filter((event) => (event.endDate ?? event.date) >= today).sort((a, b) => a.date.localeCompare(b.date)),
    [filtered, today],
  );

  if (events.isLoading) return <PageSkeleton cards={3} />;
  if (events.isError || !events.data) {
    return <QueryError message={employeeErrorMessage(events.error)} onRetry={() => void events.refetch()} />;
  }

  const goToday = () => {
    setCursor(today);
    setSelectedDate(today);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Schedule
          </>
        }
        title="Calendar"
        description="Company holidays, meetings, training, task deadlines, approved leave and your personal events."
        actions={
          <Button variant="secondary" onClick={goToday}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" /> Today
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="icon" aria-label="Previous month" onClick={() => setCursor(addMonths(cursor, -1))}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <h2 className="min-w-[170px] text-center text-[16px] font-semibold tracking-[-0.02em] text-ink">
            {monthLabel(cursor)}
          </h2>
          <Button variant="secondary" size="icon" aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))}>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <Select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value as CalendarEventType | 'All')}
          aria-label="Filter events by type"
          className="w-48"
        >
          <option value="All">All event types</option>
          {EVENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        {/* Month grid */}
        <section className="surface-card p-3 sm:p-5">
          <div className="grid grid-cols-7 gap-1 pb-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <div
                key={day}
                className="py-1 text-center font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-faint"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {grid.map((cell) => {
              const dayEvents = filtered.filter((event) => eventOnDate(event, cell.date));
              const isToday = cell.date === today;
              const isSelected = cell.date === selectedDate;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDate(cell.date)}
                  aria-label={`${formatDateLong(cell.date)}, ${dayEvents.length} event(s)`}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex min-h-[74px] flex-col items-stretch rounded-xl border p-1.5 text-left transition-all sm:min-h-[92px] sm:p-2',
                    cell.inMonth ? 'bg-surface' : 'bg-surface-2/40',
                    isSelected
                      ? 'border-accent ring-2 ring-accent/20'
                      : 'border-line/70 hover:border-line-strong hover:bg-surface-2/60',
                  )}
                >
                  <span
                    className={cn(
                      'num inline-flex h-6 w-6 shrink-0 items-center justify-center self-start rounded-full text-[11.5px] font-medium',
                      isToday && !isSelected ? 'bg-accent text-white' : '',
                      isToday && isSelected ? 'bg-accent text-white' : '',
                      !isToday && isSelected ? 'bg-accent-soft text-accent' : '',
                      !isToday && !isSelected ? (cell.inMonth ? 'text-ink-2' : 'text-faint') : '',
                    )}
                  >
                    {Number(cell.date.slice(8, 10))}
                  </span>
                  <span className="mt-1 flex flex-1 flex-col gap-0.5 overflow-hidden">
                    {dayEvents.slice(0, 2).map((event) => (
                      <span
                        key={event.id}
                        className={cn(
                          'flex items-center gap-1 truncate rounded px-1 py-px text-[9.5px] leading-tight',
                          'bg-surface-2 text-ink-2',
                        )}
                      >
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TYPE_COLORS[event.type].dot)} aria-hidden="true" />
                        <span className="truncate">{event.title}</span>
                      </span>
                    ))}
                    {dayEvents.length > 2 ? (
                      <span className="px-1 font-mono text-[9px] text-faint">+{dayEvents.length - 2} more</span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3">
            {EVENT_TYPES.map((type) => (
              <span key={type} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                <span className={cn('h-2 w-2 rounded-full', TYPE_COLORS[type].dot)} aria-hidden="true" />
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </span>
            ))}
          </div>
        </section>

        {/* Day details + upcoming */}
        <div className="space-y-4">
          <section className="surface-card p-5">
            <p className="eyebrow">Selected day</p>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">{formatDateLong(selectedDate)}</h2>
            {selectedEvents.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
                title="No events on this day"
                description="Choose another day, or change the event type filter."
                className="py-8"
              />
            ) : (
              <ul className="mt-4 space-y-2.5">
                {selectedEvents.map((event) => (
                  <li key={event.id} className="rounded-2xl border border-line bg-surface-2/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-medium leading-snug text-ink">{event.title}</p>
                      <Badge tone={TYPE_COLORS[event.type].badge}>{event.type}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                      {event.time ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" /> {formatTime(event.time)}
                        </span>
                      ) : null}
                      {event.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" aria-hidden="true" /> {event.location}
                        </span>
                      ) : null}
                    </div>
                    {event.description ? (
                      <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">{event.description}</p>
                    ) : null}
                    {event.href ? (
                      <Link
                        to={event.href}
                        className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline"
                      >
                        Open related page <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card p-5">
            <p className="eyebrow">Coming up</p>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Next events</h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted">No upcoming events for this filter.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {upcoming.slice(0, 6).map((event) => (
                  <li key={event.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCursor(event.date);
                        setSelectedDate(event.date);
                      }}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', TYPE_COLORS[event.type].dot)} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-ink">{event.title}</span>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.06em] text-faint">
                          {formatDateLong(event.date).replace(/^[A-Za-z]+,\s*/, '').replace(/,\s*\d{4}$/, '')}
                          {event.time ? ` · ${formatTime(event.time)}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
