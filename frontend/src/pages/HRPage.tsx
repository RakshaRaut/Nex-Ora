import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  Download,
  Plus,
  UserPlus,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { ATTENDANCE, DEPARTMENTS, EMPLOYEES, LEAVE_REQUESTS, PAYROLL } from '@/data/demo';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { createEmployee as createEmployeeApi, listEmployees } from '@/lib/erp-api';
import type { AttendanceRecord, Employee, EmployeeStatus, LeaveRequest } from '@/types';
import { PageHeader } from '@/components/common';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  Field,
  Input,
  Modal,
  Progress,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';
import { DataTable, InfoRow, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { DonutChart, HBarList, Panel } from '@/components/ui/charts';

type HRView = 'overview' | 'employees' | 'attendance' | 'leave' | 'payroll';

const DEPARTMENTS_LIST = Array.from(new Set(EMPLOYEES.map((e) => e.department)));
const STATUS_OPTIONS: EmployeeStatus[] = ['Active', 'On leave', 'Probation', 'Inactive'];
const LEAVE_TYPES: LeaveRequest['type'][] = ['Annual', 'Sick', 'Casual', 'Parental'];

interface PayrollRow {
  id: string;
  name: string;
  department: string;
  gross: number;
  deductions: number;
  net: number;
  status: string;
}

export function HRPage() {
  const [viewParam, setView] = useQueryParam('view', USE_DEMO_ERP_DATA ? 'overview' : 'employees');
  const availableViews: HRView[] = USE_DEMO_ERP_DATA ? ['overview', 'employees', 'attendance', 'leave', 'payroll'] : ['employees'];
  const view = (availableViews.includes(viewParam as HRView) ? viewParam : USE_DEMO_ERP_DATA ? 'overview' : 'employees') as HRView;

  const [employees, setEmployees] = useState<Employee[]>(USE_DEMO_ERP_DATA ? EMPLOYEES : []);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(LEAVE_REQUESTS);
  const [payroll, setPayroll] = useState<PayrollRow[]>(() => PAYROLL.map((row) => ({ ...row, status: row.status as string })));
  const [selected, setSelected] = useState<Employee | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | AttendanceRecord['status']>('all');
  const [leaveFilter, setLeaveFilter] = useState<'all' | LeaveRequest['status']>('all');

  const [form, setForm] = useState({ name: '', email: '', department: DEPARTMENTS_LIST[0], designation: '', status: 'Active' as EmployeeStatus, location: 'Remote' });
  const [leaveForm, setLeaveForm] = useState({ employee: EMPLOYEES[0].name, type: 'Annual' as LeaveRequest['type'], from: '2027-01-05', to: '2027-01-07', reason: '' });

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void listEmployees()
      .then(setEmployees)
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const pendingLeave = leaveRequests.filter((l) => l.status === 'Pending');
  const onLeave = employees.filter((e) => e.status === 'On leave').length;
  const presentToday = ATTENDANCE.filter((a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Remote').length;

  const filteredEmployees = useMemo(
    () =>
      employees.filter(
        (e) => (deptFilter === 'all' || e.department === deptFilter) && (statusFilter === 'all' || e.status === statusFilter),
      ),
    [employees, deptFilter, statusFilter],
  );

  const addEmployee = async (event: FormEvent) => {
    event.preventDefault();
    if (form.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error('Enter a name and a valid email address.');
      return;
    }
    if (!USE_DEMO_ERP_DATA) {
      try {
        const created = await createEmployeeApi({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          designation: form.designation.trim() || undefined,
        });
        setEmployees((prev) => [created, ...prev]);
        setAddOpen(false);
        setForm({ name: '', email: '', department: DEPARTMENTS_LIST[0], designation: '', status: 'Active', location: 'Remote' });
        toast.success(`${created.name} added to the directory.`);
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }
    const created: Employee = {
      id: `NX-${1200 + employees.length}`,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: '+1 415 555 0100',
      department: form.department,
      designation: form.designation.trim() || 'Team Member',
      status: form.status,
      joined: '2026-12-17',
      location: form.location,
      manager: 'Aanya Kapoor',
      leaveBalance: 12,
      attendance: 100,
    };
    setEmployees((prev) => [created, ...prev]);
    setAddOpen(false);
    setForm({ name: '', email: '', department: DEPARTMENTS_LIST[0], designation: '', status: 'Active', location: 'Remote' });
    toast.success(`${created.name} added to the directory`, { description: `${created.designation} · ${created.department}` });
  };

  const submitLeave = (event: FormEvent) => {
    event.preventDefault();
    const days = Math.max(1, Math.round((new Date(leaveForm.to).getTime() - new Date(leaveForm.from).getTime()) / 86_400_000) + 1);
    if (Number.isNaN(days) || new Date(leaveForm.to) < new Date(leaveForm.from)) {
      toast.error('The end date must be on or after the start date.');
      return;
    }
    const created: LeaveRequest = {
      id: `LV-${2050 + leaveRequests.length}`,
      employee: leaveForm.employee,
      type: leaveForm.type,
      from: leaveForm.from,
      to: leaveForm.to,
      days,
      reason: leaveForm.reason.trim() || 'Personal leave',
      status: 'Pending',
    };
    setLeaveRequests((prev) => [created, ...prev]);
    setLeaveOpen(false);
    setLeaveForm({ ...leaveForm, reason: '' });
    toast.success('Leave request submitted', { description: `${created.days} day(s) for ${created.employee} · pending approval.` });
  };

  const decideLeave = (id: string, decision: 'Approved' | 'Rejected') => {
    setLeaveRequests((prev) => prev.map((l) => (l.id === id ? { ...l, status: decision } : l)));
    const request = leaveRequests.find((l) => l.id === id);
    toast.success(`Leave ${decision.toLowerCase()}`, { description: `${request?.employee ?? 'Request'} · ${request?.days ?? 0} day(s). The employee was notified.` });
  };

  const runPayroll = () => {
    setPayroll((prev) => prev.map((row) => ({ ...row, status: 'Processed' })));
    toast.success('Payroll processed for December 2026', { description: `${payroll.length} payslips generated. Payslips are now visible to employees.` });
  };

  const exportPayroll = () => {
    downloadCsv(
      'nexora-payroll-december-2026',
      ['Name', 'Department', 'Gross', 'Deductions', 'Net', 'Status'],
      payroll.map((row) => [row.name, row.department, row.gross, row.deductions, row.net, row.status]),
    );
    toast.success('Payroll exported as CSV');
  };

  const employeeColumns: Column<Employee>[] = [
    {
      key: 'employee',
      header: 'Employee',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="font-mono text-[10px] text-muted">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-ink-2">{row.designation}</p>
          <p className="truncate text-[11px] text-muted">{row.department}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'location', header: 'Location', render: (row) => <span className="text-muted">{row.location}</span> },
    {
      key: 'leave',
      header: 'Leave left',
      align: 'right',
      sortValue: (row) => row.leaveBalance,
      render: (row) => <span className="num font-medium text-ink">{row.leaveBalance} d</span>,
    },
    {
      key: 'attendance',
      header: 'Attendance',
      render: (row) => (
        <div className="flex min-w-[110px] items-center gap-2">
          <Progress value={row.attendance} tone={row.attendance >= 95 ? 'success' : row.attendance >= 90 ? 'accent' : 'warning'} className="w-16" />
          <span className="num text-[11.5px] text-ink-2">{row.attendance}%</span>
        </div>
      ),
    },
  ];

  const attendanceColumns: Column<AttendanceRecord>[] = [
    { key: 'employee', header: 'Employee', sortValue: (row) => row.employee, render: (row) => <span className="font-medium text-ink">{row.employee}</span> },
    { key: 'department', header: 'Department', render: (row) => <span className="text-muted">{row.department}</span> },
    { key: 'checkIn', header: 'Check in', render: (row) => <span className="num">{row.checkIn}</span> },
    { key: 'checkOut', header: 'Check out', render: (row) => <span className="num">{row.checkOut}</span> },
    { key: 'hours', header: 'Hours', align: 'right', sortValue: (row) => row.hours, render: (row) => <span className="num">{row.hours.toFixed(1)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const leaveColumns: Column<LeaveRequest>[] = [
    {
      key: 'employee',
      header: 'Employee',
      sortValue: (row) => row.employee,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.employee} size="sm" />
          <div>
            <p className="font-medium text-ink">{row.employee}</p>
            <p className="font-mono text-[10px] text-muted">{row.id}</p>
          </div>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (row) => <Badge tone="neutral">{row.type}</Badge> },
    { key: 'dates', header: 'Dates', render: (row) => <span className="num text-muted">{row.from.slice(5)} → {row.to.slice(5)}</span> },
    { key: 'days', header: 'Days', align: 'right', sortValue: (row) => row.days, render: (row) => <span className="num font-medium text-ink">{row.days}</span> },
    { key: 'reason', header: 'Reason', render: (row) => <span className="line-clamp-1 max-w-[200px] text-muted">{row.reason}</span> },
    {
      key: 'status',
      header: 'Status / action',
      render: (row) =>
        row.status === 'Pending' ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => decideLeave(row.id, 'Approved')}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-success-bg px-2 text-[11.5px] font-medium text-success transition-colors hover:bg-success hover:text-white"
            >
              <Check className="h-3 w-3" aria-hidden="true" /> Approve
            </button>
            <button
              type="button"
              onClick={() => decideLeave(row.id, 'Rejected')}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-danger-bg px-2 text-[11.5px] font-medium text-danger transition-colors hover:bg-danger hover:text-white"
            >
              <X className="h-3 w-3" aria-hidden="true" /> Reject
            </button>
          </div>
        ) : (
          <StatusBadge status={row.status} />
        ),
    },
  ];

  const deptHeadcount = DEPARTMENTS.map((dept) => ({ label: dept.name, value: dept.headcount, color: dept.color }));
  const statusMix = [
    { name: 'Active', value: employees.filter((e) => e.status === 'Active').length, color: '#4f46e5' },
    { name: 'On leave', value: employees.filter((e) => e.status === 'On leave').length, color: '#7c83f5' },
    { name: 'Probation', value: employees.filter((e) => e.status === 'Probation').length, color: '#f2b866' },
    { name: 'Inactive', value: employees.filter((e) => e.status === 'Inactive').length, color: '#94a3b8' },
  ];

  const payrollTotals = payroll.reduce(
    (acc, row) => ({ gross: acc.gross + row.gross, deductions: acc.deductions + row.deductions, net: acc.net + row.net }),
    { gross: 0, deductions: 0, net: 0 },
  );

  return (
    <div>
      <PageHeader
        eyebrow="People operations"
        title="Human Resources"
        description={USE_DEMO_ERP_DATA ? 'Manage the directory, daily attendance, leave and payroll for every team.' : 'Browse the employee directory and create employee records through the HR API.'}
        actions={
          <>
            {USE_DEMO_ERP_DATA ? <Button variant="secondary" onClick={() => setLeaveOpen(true)}>
              <CalendarDays className="h-4 w-4" aria-hidden="true" /> Request leave
            </Button> : null}
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" /> Add employee
            </Button>
          </>
        }
      />

      {!USE_DEMO_ERP_DATA ? <ApiDataNotice>Live API data: employee directory records are read from and created in PostgreSQL. Attendance, leave, payroll, department assignment, and location workflows are not currently exposed by the API.</ApiDataNotice> : null}

      <ViewTabs<HRView>
        value={view}
        onChange={setView}
        options={[
          ...(USE_DEMO_ERP_DATA ? [{ value: 'overview' as const, label: 'Overview' }] : []),
          { value: 'employees', label: 'Employees', count: employees.length },
          ...(USE_DEMO_ERP_DATA ? [{ value: 'attendance' as const, label: 'Attendance' }, { value: 'leave' as const, label: 'Leave', count: pendingLeave.length }, { value: 'payroll' as const, label: 'Payroll' }] : []),
        ]}
      />

      {view === 'overview' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatTile label="Total employees" value={employees.length + 234} hint="12 open roles" icon={<UsersRound className="h-4 w-4" aria-hidden="true" />} tone="accent" />
            <StatTile label="Present today" value={presentToday} hint="of 8 tracked on site" icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />} tone="success" />
            <StatTile label="On leave" value={onLeave} hint="Approved and scheduled" icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />} />
            <StatTile label="Pending approvals" value={pendingLeave.length} hint="Leave requests waiting" icon={<Wallet className="h-4 w-4" aria-hidden="true" />} tone="warning" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title="Headcount by department" description="Across all sites.">
              <HBarList items={deptHeadcount} />
            </Panel>
            <Panel title="Workforce mix" description="Employment status of the tracked team.">
              <DonutChart data={statusMix} height={190} centerValue={String(employees.length)} centerLabel="people" currency={false} />
            </Panel>
            <Panel
              title="Leave requests"
              description="Awaiting a decision."
              actions={
                <button type="button" onClick={() => setView('leave')} className="text-[12px] font-medium text-accent hover:underline">
                  View all
                </button>
              }
            >
              {pendingLeave.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] text-muted">No requests are waiting.</p>
              ) : (
                <ul className="space-y-2.5">
                  {pendingLeave.slice(0, 4).map((req) => (
                    <li key={req.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                      <Avatar name={req.employee} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium text-ink">{req.employee}</p>
                        <p className="font-mono text-[10px] text-muted">
                          {req.type} · {req.days} day(s) · {req.from.slice(5)} → {req.to.slice(5)}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => decideLeave(req.id, 'Approved')}
                          aria-label={`Approve leave for ${req.employee}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-success-bg text-success transition-colors hover:bg-success hover:text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => decideLeave(req.id, 'Rejected')}
                          aria-label={`Reject leave for ${req.employee}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-danger-bg text-danger transition-colors hover:bg-danger hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Payroll snapshot · December 2026" description="Gross, deductions and net for the scheduled run.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-surface-2 p-4">
                <p className="eyebrow">Gross pay</p>
                <p className="num mt-2 text-[24px] font-semibold text-ink">{formatCurrency(payrollTotals.gross)}</p>
                <p className="mt-1.5 text-[11.5px] text-muted">{payroll.length} payslips in this run</p>
              </div>
              <div className="rounded-2xl bg-surface-2 p-4">
                <p className="eyebrow">Deductions & tax</p>
                <p className="num mt-2 text-[24px] font-semibold text-ink">{formatCurrency(payrollTotals.deductions)}</p>
                <p className="mt-1.5 text-[11.5px] text-muted">Configurable tax policy</p>
              </div>
              <div className="rounded-2xl bg-nav p-4 text-white">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-lime">Net payable</p>
                <p className="num mt-2 text-[24px] font-semibold text-white">{formatCurrency(payrollTotals.net)}</p>
                <p className="mt-1.5 text-[11.5px] text-nav-muted">Scheduled for 28 December</p>
              </div>
            </div>
          </Panel>
        </div>
      ) : null}

      {view === 'employees' ? (
        <div>
          <DataTable<Employee>
            rows={filteredEmployees}
            columns={employeeColumns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.name} ${row.email} ${row.department} ${row.designation} ${row.id}`}
            placeholder="Search people, roles, departments…"
            onRowClick={setSelected}
            toolbar={
              <>
                <Select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  aria-label="Filter by department"
                  className="w-40"
                >
                  <option value="all">All departments</option>
                  {DEPARTMENTS_LIST.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </Select>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="w-36"
                >
                  <option value="all">All statuses</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </>
            }
          />
          <p className="mt-3 text-center text-[11.5px] text-muted">Click a row to open the employee profile.</p>
        </div>
      ) : null}

      {view === 'attendance' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {(['Present', 'Late', 'Remote', 'Absent'] as const).map((status) => (
              <StatTile
                key={status}
                label={status}
                value={ATTENDANCE.filter((a) => a.status === status).length}
                hint="Today · 17 Dec 2026"
                tone={status === 'Absent' ? 'danger' : status === 'Late' ? 'warning' : status === 'Remote' ? 'accent' : 'success'}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'Present', 'Late', 'Remote', 'Absent'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setAttendanceFilter(status)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors',
                  attendanceFilter === status
                    ? 'border-accent/30 bg-accent-soft text-accent'
                    : 'border-line bg-surface text-muted hover:text-ink',
                )}
              >
                {status === 'all' ? 'Everyone' : status}
              </button>
            ))}
          </div>
          <DataTable<AttendanceRecord>
            rows={attendanceFilter === 'all' ? ATTENDANCE : ATTENDANCE.filter((a) => a.status === attendanceFilter)}
            columns={attendanceColumns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.employee} ${row.department}`}
            placeholder="Search attendance…"
            pageSize={8}
          />
          <p className="text-[11.5px] text-muted">
            Policy: one record per employee per day. Late arrivals are flagged after 09:10. Absences after the cutoff become unpaid unless leave is approved.
          </p>
        </div>
      ) : null}

      {view === 'leave' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setLeaveFilter(status)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors',
                  leaveFilter === status
                    ? 'border-accent/30 bg-accent-soft text-accent'
                    : 'border-line bg-surface text-muted hover:text-ink',
                )}
              >
                {status === 'all' ? 'All requests' : status}
              </button>
            ))}
          </div>
          <DataTable<LeaveRequest>
            rows={leaveFilter === 'all' ? leaveRequests : leaveRequests.filter((l) => l.status === leaveFilter)}
            columns={leaveColumns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.employee} ${row.type} ${row.reason}`}
            placeholder="Search leave requests…"
            pageSize={8}
          />
        </div>
      ) : null}

      {view === 'payroll' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatTile label="Gross pay" value={formatCurrency(payrollTotals.gross)} hint="December 2026 run" icon={<Wallet className="h-4 w-4" aria-hidden="true" />} tone="accent" />
            <StatTile label="Deductions" value={formatCurrency(payrollTotals.deductions)} hint="Tax and benefits" />
            <StatTile label="Net payable" value={formatCurrency(payrollTotals.net)} hint="Due 28 December" tone="success" />
            <StatTile label="Payslips" value={payroll.length} hint={payroll.every((p) => p.status === 'Processed') ? 'Processed' : 'Scheduled'} />
          </div>
          <div className="surface-card overflow-hidden p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">December 2026 payroll</h2>
                <p className="mt-0.5 text-[12px] text-muted">Restricted to HR and payroll permissions. All figures are in USD.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={exportPayroll}>
                  <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
                </Button>
                <Button variant="primary" onClick={runPayroll}>
                  <Wallet className="h-4 w-4" aria-hidden="true" /> Run payroll
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-[12.5px]">
                <thead>
                  <tr className="border-b border-line bg-surface-2/70 font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">
                    <th className="px-4 py-2.5 text-left font-medium">Employee</th>
                    <th className="px-4 py-2.5 text-left font-medium">Department</th>
                    <th className="px-4 py-2.5 text-right font-medium">Gross</th>
                    <th className="px-4 py-2.5 text-right font-medium">Deductions</th>
                    <th className="px-4 py-2.5 text-right font-medium">Net pay</th>
                    <th className="px-4 py-2.5 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll.map((row) => (
                    <tr key={row.name} className="border-b border-line/70 last:border-0 hover:bg-surface-2/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.name} size="sm" />
                          <span className="font-medium text-ink">{row.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted">{row.department}</td>
                      <td className="num px-4 py-3 text-right">{formatCurrency(row.gross, { cents: true })}</td>
                      <td className="num px-4 py-3 text-right text-muted">{formatCurrency(row.deductions, { cents: true })}</td>
                      <td className="num px-4 py-3 text-right font-medium text-ink">{formatCurrency(row.net, { cents: true })}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* Employee drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `${selected.id} · ${selected.department}` : undefined}
        title={selected?.name ?? ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
            {USE_DEMO_ERP_DATA ? <Button variant="primary" onClick={() => { toast.success('Profile edit opened', { description: 'Changes are recorded in the audit log.' }); setSelected(null); }}>
              Edit profile
            </Button> : null}
          </>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} size="xl" />
              <div>
                <p className="text-[15px] font-semibold text-ink">{selected.designation}</p>
                <p className="text-[12.5px] text-muted">{selected.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={selected.status} />
                  <Badge tone="neutral">{selected.location}</Badge>
                </div>
              </div>
            </div>

            {USE_DEMO_ERP_DATA ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
                <p className="eyebrow">Leave balance</p>
                <p className="num mt-2 text-[22px] font-semibold text-ink">{selected.leaveBalance} days</p>
                <Progress value={(selected.leaveBalance / 20) * 100} tone="accent" className="mt-2.5" />
                <p className="mt-1.5 text-[11px] text-muted">of 20 annual days</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
                <p className="eyebrow">Attendance rate</p>
                <p className="num mt-2 text-[22px] font-semibold text-ink">{selected.attendance}%</p>
                <Progress value={selected.attendance} tone={selected.attendance >= 95 ? 'success' : 'accent'} className="mt-2.5" />
                <p className="mt-1.5 text-[11px] text-muted">Last 90 days</p>
              </div>
            </div>
            ) : null}

            <dl>
              <InfoRow label="Phone">{selected.phone}</InfoRow>
              <InfoRow label="Department">{selected.department}</InfoRow>
              <InfoRow label="Reports to">{selected.manager}</InfoRow>
              <InfoRow label="Joined">{selected.joined}</InfoRow>
              <InfoRow label="Employee ID">{selected.id}</InfoRow>
            </dl>

            {USE_DEMO_ERP_DATA ? <div>
              <p className="eyebrow mb-2.5">Recent leave</p>
              <ul className="space-y-2">
                {leaveRequests
                  .filter((l) => l.employee === selected.name)
                  .map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/50 px-3 py-2.5 text-[12px]">
                      <span className="text-ink-2">
                        {l.type} · {l.from.slice(5)} → {l.to.slice(5)} · {l.days}d
                      </span>
                      <StatusBadge status={l.status} />
                    </li>
                  ))}
                {leaveRequests.filter((l) => l.employee === selected.name).length === 0 ? (
                  <li className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-[12px] text-muted">No leave records.</li>
                ) : null}
              </ul>
            </div> : null}
          </div>
        ) : null}
      </Drawer>

      {/* Add employee modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add employee"
        description={USE_DEMO_ERP_DATA ? 'Create a directory record. Payroll and login access are separate steps.' : 'Create a directory record using the available employee fields.'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="add-employee-form">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add employee
            </Button>
          </>
        }
      >
        <form id="add-employee-form" onSubmit={addEmployee} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="emp-name" required>
            <Input id="emp-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jordan Blake" />
          </Field>
          <Field label="Work email" htmlFor="emp-email" required>
            <Input id="emp-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jordan@northstar.demo" />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Department" htmlFor="emp-dept">
            <Select id="emp-dept" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              {DEPARTMENTS_LIST.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </Field> : null}
          <Field label="Designation" htmlFor="emp-role">
            <Input id="emp-role" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Operations Analyst" />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Status" htmlFor="emp-status">
            <Select id="emp-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EmployeeStatus })}>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field> : null}
          {USE_DEMO_ERP_DATA ? <Field label="Location" htmlFor="emp-location">
            <Input id="emp-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field> : null}
        </form>
      </Modal>

      {/* Leave request modal */}
      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Request leave"
        description="Requests go to a manager for approval. Overlapping approved leave is not allowed."
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaveOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="leave-form">
              Submit request
            </Button>
          </>
        }
      >
        <form id="leave-form" onSubmit={submitLeave} className="grid gap-4 sm:grid-cols-2">
          <Field label="Employee" htmlFor="leave-emp" className="sm:col-span-2">
            <Select id="leave-emp" value={leaveForm.employee} onChange={(e) => setLeaveForm({ ...leaveForm, employee: e.target.value })}>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.name}>
                  {emp.name} · {emp.department}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Leave type" htmlFor="leave-type">
            <Select id="leave-type" value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value as LeaveRequest['type'] })}>
              {LEAVE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="From" htmlFor="leave-from">
            <Input id="leave-from" type="date" value={leaveForm.from} onChange={(e) => setLeaveForm({ ...leaveForm, from: e.target.value })} />
          </Field>
          <Field label="To" htmlFor="leave-to">
            <Input id="leave-to" type="date" value={leaveForm.to} onChange={(e) => setLeaveForm({ ...leaveForm, to: e.target.value })} />
          </Field>
          <Field label="Reason" htmlFor="leave-reason" className="sm:col-span-2">
            <Textarea id="leave-reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Family trip" />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

