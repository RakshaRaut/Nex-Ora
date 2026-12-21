import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Download, LogIn, LogOut, Timer, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { downloadCsv } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Button, EmptyState, Progress, Select } from '@/components/ui/primitives';
import { DataTable, StatTile, type Column } from '@/components/ui/table';
import {
  useAttendanceHistory,
  useAttendanceSummary,
  useCheckIn,
  useCheckOut,
  useTodayAttendance,
} from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { AttendanceStatusBadge, PageSkeleton, QueryError } from '../components/shared';
import { formatDateLong, formatDateShort, formatTime, relativeDay, todayISO } from '../lib/dates';
import type { AttendanceRecord, AttendanceStatus } from '../types';

const STATUS_OPTIONS: (AttendanceStatus | 'All')[] = [
  'All',
  'Present',
  'Late',
  'Absent',
  'Leave',
  'Remote',
  'Holiday',
  'Weekend',
];

export function EmployeeAttendancePage() {
  const today = useTodayAttendance();
  const summary = useAttendanceSummary();
  const history = useAttendanceHistory();
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'All'>('All');

  const records = useMemo(() => {
    const rows = history.data ?? [];
    if (statusFilter === 'All') return rows;
    return rows.filter((row) => row.status === statusFilter);
  }, [history.data, statusFilter]);

  if (today.isLoading || summary.isLoading || history.isLoading) return <PageSkeleton cards={4} />;
  if (today.isError || summary.isError || history.isError || !today.data || !summary.data || !history.data) {
    return (
      <QueryError
        message={employeeErrorMessage(today.error ?? summary.error ?? history.error)}
        onRetry={() => {
          void today.refetch();
          void summary.refetch();
          void history.refetch();
        }}
      />
    );
  }

  const current = today.data;
  const stats = summary.data;

  const handleCheckIn = () => {
    checkIn.mutate(undefined, {
      onSuccess: (result) => {
        toast.success('Checked in', { description: `Your day started at ${formatTime(result.checkIn)}.` });
      },
      onError: (error) => toast.error('Could not check in', { description: employeeErrorMessage(error) }),
    });
  };

  const handleCheckOut = () => {
    checkOut.mutate(undefined, {
      onSuccess: (result) => {
        toast.success('Checked out', {
          description: `Recorded at ${formatTime(result.checkOut)} · ${result.hours.toFixed(2)} hours today.`,
        });
      },
      onError: (error) => toast.error('Could not check out', { description: employeeErrorMessage(error) }),
    });
  };

  const exportCsv = () => {
    downloadCsv(
      `attendance-${todayISO()}`,
      ['Date', 'Check in', 'Check out', 'Hours', 'Status', 'Remarks'],
      history.data.map((row) => [row.date, row.checkIn ?? '', row.checkOut ?? '', row.hours, row.status, row.remarks ?? '']),
    );
    toast.success('Attendance exported', { description: 'The CSV file was downloaded.' });
  };

  const columns: Column<AttendanceRecord>[] = [
    {
      key: 'date',
      header: 'Date',
      sortValue: (row) => row.date,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{formatDateShort(row.date)}</p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-faint">{relativeDay(row.date)}</p>
        </div>
      ),
    },
    {
      key: 'checkIn',
      header: 'Check in',
      sortValue: (row) => row.checkIn ?? '',
      render: (row) => <span className="num">{formatTime(row.checkIn)}</span>,
    },
    {
      key: 'checkOut',
      header: 'Check out',
      sortValue: (row) => row.checkOut ?? '',
      render: (row) => <span className="num">{formatTime(row.checkOut)}</span>,
    },
    {
      key: 'hours',
      header: 'Hours',
      align: 'right',
      sortValue: (row) => row.hours,
      render: (row) => <span className="num">{row.hours > 0 ? row.hours.toFixed(2) : '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <AttendanceStatusBadge status={row.status} />,
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row) => <span className="text-muted">{row.remarks || '—'}</span>,
    },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Time and attendance
          </>
        }
        title="Attendance"
        description="Check in and out for today, and review your recorded attendance for the month."
        actions={
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
          </Button>
        }
      />

      <section className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.95fr)]">
        <article className="surface-card relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/[0.08] blur-3xl" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Today</p>
              <p className="mt-1.5 text-[15px] font-semibold text-ink">{formatDateLong(current.date)}</p>
            </div>
            <AttendanceStatusBadge status={current.status} />
          </div>

          <dl className="relative mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Check in
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{formatTime(current.checkIn)}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Check out
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{formatTime(current.checkOut)}</dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Hours
              </dt>
              <dd className="num mt-2 text-[20px] font-semibold leading-none text-ink">{current.hours.toFixed(2)}</dd>
            </div>
          </dl>

          <div className="relative mt-5 flex flex-wrap items-center gap-2">
            {current.canCheckIn && permissions.checkIn ? (
              <Button variant="accent" onClick={handleCheckIn} loading={checkIn.isPending}>
                <LogIn className="h-4 w-4" aria-hidden="true" /> Check in
              </Button>
            ) : null}
            {current.canCheckOut && permissions.checkOut ? (
              <Button variant="primary" onClick={handleCheckOut} loading={checkOut.isPending}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> Check out
              </Button>
            ) : null}
            {!current.canCheckIn && !current.canCheckOut ? (
              <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-success-bg px-3.5 text-[12.5px] font-medium text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Attendance complete for today
              </span>
            ) : null}
          </div>

          <p className="relative mt-4 flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
            {permissions.requestAttendanceCorrection
              ? 'If a record looks wrong, request a correction from the history below.'
              : 'If a record looks wrong, contact HR through Help and Support. Attendance corrections need authorisation.'}
          </p>
        </article>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <StatTile
            label="Attendance this month"
            value={`${stats.attendancePercent}%`}
            hint={`${stats.presentDays} of ${stats.totalWorkingDays} working days`}
            icon={<Timer className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
          <StatTile
            label="Total hours"
            value={`${stats.totalHours}h`}
            hint="Recorded this month"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone="accent"
          />
          <StatTile
            label="Late arrivals"
            value={stats.lateArrivals}
            hint="Flagged after 09:15"
            icon={<TriangleAlert className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
          />
          <StatTile
            label="Absent / leave"
            value={`${stats.absentDays} / ${stats.leaveDays}`}
            hint="Days this month"
            icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
            tone="info"
          />
        </div>
      </section>

      <section className="surface-card mb-4 p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Monthly summary</p>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Attendance rate</h2>
          </div>
          <span className="num text-[13px] font-semibold text-ink">{stats.attendancePercent}%</span>
        </div>
        <Progress
          value={stats.attendancePercent}
          tone={stats.attendancePercent >= 90 ? 'success' : stats.attendancePercent >= 75 ? 'accent' : 'warning'}
          label="Monthly attendance percentage"
        />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
          <span>Working days: {stats.totalWorkingDays}</span>
          <span>Present: {stats.presentDays}</span>
          <span>Absent: {stats.absentDays}</span>
          <span>Leave: {stats.leaveDays}</span>
          <span>Late: {stats.lateArrivals}</span>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">History</p>
            <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Daily records</h2>
          </div>
        </div>
        {history.data.length === 0 ? (
          <div className="surface-card">
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
              title="No attendance records yet"
              description="Your daily attendance will appear here after you check in."
            />
          </div>
        ) : (
          <DataTable
            rows={records}
            columns={columns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.date} ${row.status} ${row.remarks ?? ''}`}
            placeholder="Search by date, status or remark…"
            pageSize={10}
            initialSort={{ key: 'date', direction: 'desc' }}
            emptyTitle="No records match this filter"
            emptyDescription="Choose a different attendance status."
            toolbar={
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as AttendanceStatus | 'All')}
                aria-label="Filter by status"
                className="w-44"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status === 'All' ? 'All statuses' : status}
                  </option>
                ))}
              </Select>
            }
          />
        )}
      </section>
    </div>
  );
}
