import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  LogIn,
  LogOut,
  Megaphone,
  ReceiptText,
  Sparkles,
  Timer,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, Progress } from '@/components/ui/primitives';
import { StatTile } from '@/components/ui/table';
import {
  useCheckIn,
  useCheckOut,
  useDashboard,
  useMarkAnnouncementRead,
  useProfile,
} from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import {
  AnnouncementPriorityBadge,
  AttendanceStatusBadge,
  PageSkeleton,
  QueryError,
} from '../components/shared';
import { formatTime, formatDayMonth, formatDateLong, todayISO } from '../lib/dates';
import type { CalendarEventType, EmployeeActivityType } from '../types';

const EVENT_DOT: Record<CalendarEventType, string> = {
  holiday: 'bg-accent',
  leave: 'bg-info',
  task: 'bg-warning',
  meeting: 'bg-success',
  training: 'bg-info',
  deadline: 'bg-danger',
  personal: 'bg-muted',
};

const ACTIVITY_TONE: Record<EmployeeActivityType, string> = {
  leave: 'bg-info-bg text-info',
  attendance: 'bg-success-bg text-success',
  payroll: 'bg-accent-soft text-accent',
  task: 'bg-warning-bg text-warning',
  document: 'bg-surface-3 text-ink-2',
  announcement: 'bg-lime/60 text-lime-ink',
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function eventDateLabel(event: { date: string; endDate?: string }): string {
  if (event.endDate && event.endDate !== event.date) {
    return `${formatDayMonth(event.date)} – ${formatDayMonth(event.endDate)}`;
  }
  return formatDayMonth(event.date);
}

export function EmployeeDashboardPage() {
  const { data: profile } = useProfile();
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const markAnnouncementRead = useMarkAnnouncementRead();

  if (isLoading) return <PageSkeleton cards={4} />;
  if (isError || !data) {
    return <QueryError message={employeeErrorMessage(error)} onRetry={() => refetch()} />;
  }

  const firstName = profile?.name.split(' ')[0] ?? 'there';
  const openTasks = data.tasks.filter((task) => task.status !== 'Completed');
  const completedTasks = data.tasks.length - openTasks.length;
  const leaveRemaining = data.leaveBalances.reduce((sum, balance) => sum + balance.remaining, 0);
  const leaveAllocated = data.leaveBalances.reduce((sum, balance) => sum + balance.allocated, 0);
  const unreadAnnouncements = data.announcements.filter((item) => !item.read).length;
  const today = data.attendance;

  const handleCheckIn = () => {
    checkIn.mutate(undefined, {
      onSuccess: (result) => {
        toast.success('Checked in', { description: `Your day started at ${formatTime(result.checkIn)}.` });
      },
      onError: (mutationError) => toast.error('Could not check in', { description: employeeErrorMessage(mutationError) }),
    });
  };

  const handleCheckOut = () => {
    checkOut.mutate(undefined, {
      onSuccess: (result) => {
        toast.success('Checked out', { description: `Recorded at ${formatTime(result.checkOut)} · ${result.hours.toFixed(2)} hours today.` });
      },
      onError: (mutationError) => toast.error('Could not check out', { description: employeeErrorMessage(mutationError) }),
    });
  };

  const markRead = (id: string, title: string) => {
    markAnnouncementRead.mutate(id, {
      onSuccess: () => toast.success('Marked as read', { description: title }),
      onError: (mutationError) => toast.error('Could not update announcement', { description: employeeErrorMessage(mutationError) }),
    });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> {formatDateLong(todayISO())}
          </>
        }
        title={
          <>
            {greeting()}, {firstName}.
          </>
        }
        description="Here is your workday at a glance — attendance, leave, tasks, pay and company updates."
        actions={
          <>
            <Link
              to="/employee/leaves?apply=1"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              <CalendarRange className="h-4 w-4" aria-hidden="true" /> Apply for leave
            </Link>
            <Link
              to="/employee/assistant"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13.5px] font-medium text-white shadow-[0_10px_24px_-12px_var(--accent)] transition-all hover:bg-accent-hover active:scale-[0.97] dark:text-[#0b1020]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Ask Nexora
            </Link>
          </>
        }
      />

      {/* Today + quick stats */}
      <section className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.95fr)]">
        <article className="surface-card relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/[0.08] blur-3xl" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Today&apos;s attendance</p>
              <p className="mt-1.5 text-[15px] font-semibold text-ink">{formatDateLong(today.date)}</p>
            </div>
            <AttendanceStatusBadge status={today.status} />
          </div>

          <dl className="relative mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Check in
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{formatTime(today.checkIn)}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Check out
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{formatTime(today.checkOut)}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Hours
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{today.hours.toFixed(2)}</dd>
            </div>
          </dl>

          <div className="relative mt-5 flex flex-wrap items-center gap-2">
            {today.canCheckIn ? (
              <Button variant="accent" onClick={handleCheckIn} loading={checkIn.isPending}>
                <LogIn className="h-4 w-4" aria-hidden="true" /> Check in
              </Button>
            ) : null}
            {today.canCheckOut ? (
              <Button variant="primary" onClick={handleCheckOut} loading={checkOut.isPending}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> Check out
              </Button>
            ) : null}
            {!today.canCheckIn && !today.canCheckOut ? (
              <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-success-bg px-3.5 text-[12.5px] font-medium text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Attendance complete for today
              </span>
            ) : null}
            <Link to="/employee/attendance" className="ml-auto inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">
              View attendance <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </article>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <StatTile
            label="Attendance this month"
            value={`${data.attendanceSummary.attendancePercent}%`}
            hint={`${data.attendanceSummary.presentDays} of ${data.attendanceSummary.totalWorkingDays} working days`}
            icon={<Timer className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
          <StatTile
            label="Leave remaining"
            value={`${leaveRemaining} days`}
            hint={`${data.pendingLeaveRequests} pending request(s)`}
            icon={<CalendarRange className="h-4 w-4" aria-hidden="true" />}
            tone="info"
          />
          <StatTile
            label="Open tasks"
            value={openTasks.length}
            hint={`${completedTasks} completed`}
            icon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
          />
          <StatTile
            label="Next payroll"
            value={formatDayMonth(data.nextPayrollDate)}
            hint={`Unread announcements: ${unreadAnnouncements}`}
            icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
            tone="accent"
          />
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Left column */}
        <div className="space-y-4 xl:col-span-2">
          {/* Leave balances */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Leave balances</p>
                <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Your time off this year</h2>
              </div>
              <Link to="/employee/leaves" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">
                Manage leave <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.leaveBalances.map((balance) => {
                const percent = balance.allocated === 0 ? 0 : (balance.remaining / balance.allocated) * 100;
                return (
                  <div key={balance.type} className="rounded-2xl border border-line bg-surface-2/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-ink">{balance.type} leave</p>
                      <Badge tone={balance.remaining > 0 ? 'neutral' : 'warning'}>{balance.remaining} left</Badge>
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-faint">
                      {balance.used} used · {balance.pending} pending · {balance.allocated} allocated
                    </p>
                    <Progress value={percent} tone={percent < 25 ? 'warning' : 'accent'} label={`${balance.type} leave remaining`} className="mt-3" />
                  </div>
                );
              })}
            </div>
            {leaveAllocated === 0 ? (
              <p className="mt-3 text-[12px] text-muted">No leave allocation found for this year.</p>
            ) : null}
          </section>

          {/* Tasks */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Assigned work</p>
                <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Tasks that need you</h2>
              </div>
              <Link to="/employee/tasks" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">
                All tasks <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {openTasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
                title="No open tasks"
                description="Everything assigned to you is complete."
                className="py-8"
              />
            ) : (
              <ul className="space-y-2">
                {openTasks.slice(0, 4).map((task) => (
                  <li key={task.id}>
                    <Link
                      to="/employee/tasks"
                      className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/50 px-4 py-3 transition-all hover:-translate-y-px hover:border-line-strong hover:bg-surface-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">{task.title}</span>
                        <span className="mt-0.5 block truncate font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                          {task.id} · due {formatDayMonth(task.dueDate)} · {task.progress}% done
                        </span>
                      </span>
                      <span className="hidden sm:block">
                        <Badge
                          tone={
                            task.priority === 'Urgent' ? 'danger' : task.priority === 'High' ? 'warning' : task.priority === 'Medium' ? 'info' : 'neutral'
                          }
                        >
                          {task.priority}
                        </Badge>
                      </span>
                      <span className="text-[11.5px] font-medium text-ink-2">{task.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent activity */}
          <section className="surface-card p-5 sm:p-6">
            <p className="eyebrow">Recent activity</p>
            <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">What changed lately</h2>
            {data.recentActivity.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-muted">
                No recent activity yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-1">
                {data.recentActivity.map((activity, index) => (
                  <li key={activity.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', ACTIVITY_TONE[activity.type])}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      </span>
                      {index < data.recentActivity.length - 1 ? <span className="my-1 w-px flex-1 bg-line" aria-hidden="true" /> : null}
                    </div>
                    <div className="min-w-0 flex-1 pb-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <p className="text-[13px] font-medium text-ink">{activity.title}</p>
                        <span className="font-mono text-[10px] text-faint">{activity.time}</span>
                      </div>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{activity.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Upcoming events */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Calendar</p>
                <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Coming up</h2>
              </div>
              <Link to="/employee/calendar" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">
                Calendar <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {data.upcomingEvents.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-muted">
                No upcoming events.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {data.upcomingEvents.slice(0, 5).map((event) => (
                  <li key={event.id} className="flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-2">
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', EVENT_DOT[event.type])} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-ink">{event.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                        {eventDateLabel(event)}
                        {event.time ? ` · ${formatTime(event.time)}` : ''} · {event.type}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming holidays */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Upcoming holidays</h2>
            </div>
            {data.upcomingHolidays.length === 0 ? (
              <p className="text-[12.5px] text-muted">No holidays scheduled ahead.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.upcomingHolidays.map((holiday) => (
                  <li key={holiday.id} className="flex items-center justify-between gap-3 border-b border-line/70 pb-2.5 last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-ink">{holiday.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{formatDateLong(holiday.date)}</p>
                    </div>
                    <Badge tone="accent">{formatDayMonth(holiday.date)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Announcements */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime/60 text-lime-ink">
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Announcements</h2>
              </div>
              <Link to="/employee/announcements" className="text-[12.5px] font-medium text-accent hover:underline">
                View all
              </Link>
            </div>
            {data.announcements.length === 0 ? (
              <p className="text-[12.5px] text-muted">No announcements right now.</p>
            ) : (
              <ul className="space-y-2">
                {data.announcements.slice(0, 4).map((announcement) => (
                  <li key={announcement.id} className="rounded-2xl border border-line bg-surface-2/50 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <Link to="/employee/announcements" className="min-w-0 text-[12.5px] font-medium leading-snug text-ink hover:text-accent">
                        {announcement.title}
                      </Link>
                      <AnnouncementPriorityBadge priority={announcement.priority} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{announcement.body}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-faint">
                        {announcement.category} · {formatDayMonth(announcement.publishedAt)}
                      </span>
                      {!announcement.read ? (
                        <button
                          type="button"
                          onClick={() => markRead(announcement.id, announcement.title)}
                          disabled={markAnnouncementRead.isPending}
                          className="text-[11px] font-medium text-accent hover:underline disabled:opacity-50"
                        >
                          Mark as read
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-faint">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Read
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Payslip shortcut */}
          <Link
            to="/employee/payroll"
            className="surface-card flex items-center gap-3.5 p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <ReceiptText className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">My Payroll</span>
              <span className="mt-0.5 block text-[11.5px] text-muted">Next pay day: {formatDateLong(data.nextPayrollDate)}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
