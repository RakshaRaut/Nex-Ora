import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarRange, CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Badge, Button, Drawer, EmptyState, Field, Input, Modal, Progress, Select, Textarea } from '@/components/ui/primitives';
import { InfoRow, StatTile, ViewTabs } from '@/components/ui/table';
import {
  useApplyLeave,
  useCancelLeave,
  useLeaveBalances,
  useLeaveRequests,
} from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { ConfirmDialog, LeaveStatusBadge, PageSkeleton, QueryError } from '../components/shared';
import { addDays, countWorkingDays, formatDateShort, formatDayMonth, todayISO } from '../lib/dates';
import type { LeaveApplicationInput, LeaveRequestItem, LeaveStatus, LeaveType } from '../types';

const LEAVE_TYPES: LeaveType[] = ['Annual', 'Sick', 'Casual', 'Unpaid', 'Parental'];
const STATUS_TABS: (LeaveStatus | 'All')[] = ['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'];

const STEP_TONE: Record<LeaveRequestItem['approval'][number]['state'], string> = {
  done: 'bg-success text-white',
  current: 'bg-accent text-white',
  upcoming: 'bg-surface-3 text-muted',
  rejected: 'bg-danger text-white',
};

interface ApplyFormState {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  contactDuringLeave: string;
  documentName: string;
}

function emptyForm(): ApplyFormState {
  const start = addDays(todayISO(), 1);
  return {
    type: 'Annual',
    startDate: start,
    endDate: start,
    reason: '',
    contactDuringLeave: '',
    documentName: '',
  };
}

export function EmployeeLeavesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const balances = useLeaveBalances();
  const requests = useLeaveRequests();
  const applyLeave = useApplyLeave();
  const cancelLeave = useCancelLeave();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  const [statusTab, setStatusTab] = useState<LeaveStatus | 'All'>('All');
  const [applyOpen, setApplyOpen] = useState(() => searchParams.get('apply') === '1');
  const [form, setForm] = useState<ApplyFormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<LeaveRequestItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<LeaveRequestItem | null>(null);

  const clearApplyQuery = () => {
    if (!searchParams.get('apply')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('apply');
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const rows = requests.data ?? [];
    if (statusTab === 'All') return rows;
    return rows.filter((row) => row.status === statusTab);
  }, [requests.data, statusTab]);

  const selectedBalance = balances.data?.find((balance) => balance.type === form.type);
  const workingDays = useMemo(
    () => countWorkingDays(form.startDate, form.endDate),
    [form.startDate, form.endDate],
  );

  if (balances.isLoading || requests.isLoading) return <PageSkeleton cards={4} />;
  if (balances.isError || requests.isError || !balances.data || !requests.data) {
    return (
      <QueryError
        message={employeeErrorMessage(balances.error ?? requests.error)}
        onRetry={() => {
          void balances.refetch();
          void requests.refetch();
        }}
      />
    );
  }

  const openApply = () => {
    if (!permissions.applyLeave) {
      toast.error('Leave applications are not available for your account.');
      return;
    }
    setForm(emptyForm());
    setErrors({});
    setApplyOpen(true);
  };

  const closeApply = () => {
    if (applyLeave.isPending) return;
    setApplyOpen(false);
    clearApplyQuery();
  };

  const validate = (state: ApplyFormState): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!state.startDate) next.startDate = 'Choose a start date.';
    if (!state.endDate) next.endDate = 'Choose an end date.';
    if (state.startDate && state.endDate && state.endDate < state.startDate) {
      next.endDate = 'The end date must be on or after the start date.';
    }
    if (workingDays === 0) next.endDate = 'The selected dates contain no working days.';
    if (state.reason.trim().length < 5) next.reason = 'Add a short reason for your leave request.';
    if (state.contactDuringLeave.trim() && !/^[+0-9()\-\s]{7,20}$/.test(state.contactDuringLeave.trim())) {
      next.contactDuringLeave = 'Enter a valid phone number.';
    }
    return next;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const input: LeaveApplicationInput = {
      type: form.type,
      startDate: form.startDate,
      endDate: form.endDate,
      reason: form.reason.trim(),
      contactDuringLeave: form.contactDuringLeave.trim() || undefined,
      documentName: form.documentName.trim() || undefined,
    };
    applyLeave.mutate(input, {
      onSuccess: (request) => {
        toast.success('Leave request submitted', {
          description: `${request.id} · ${request.days} working day(s) · waiting for manager review.`,
        });
        setApplyOpen(false);
        clearApplyQuery();
        setForm(emptyForm());
      },
      onError: (error) => toast.error('Could not submit leave request', { description: employeeErrorMessage(error) }),
    });
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancelLeave.mutate(cancelTarget.id, {
      onSuccess: () => {
        toast.success('Leave request cancelled', { description: `${cancelTarget.id} was withdrawn.` });
        setCancelTarget(null);
        setSelected(null);
      },
      onError: (error) => toast.error('Could not cancel request', { description: employeeErrorMessage(error) }),
    });
  };

  const totalRemaining = balances.data.reduce((sum, balance) => sum + balance.remaining, 0);
  const pendingCount = requests.data.filter((request) => request.status === 'Pending').length;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Time off
          </>
        }
        title="Leave Management"
        description="Check your balances, apply for leave and follow every request through approval."
        actions={
          <Button variant="primary" onClick={openApply}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Apply for leave
          </Button>
        }
      />

      {/* Balances */}
      <section className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatTile
          label="Total remaining"
          value={`${totalRemaining} days`}
          hint={`${pendingCount} pending request(s)`}
          icon={<CalendarRange className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        {balances.data.map((balance) => {
          const percent = balance.allocated === 0 ? 0 : (balance.remaining / balance.allocated) * 100;
          return (
            <article key={balance.type} className="surface-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-muted">{balance.type} leave</p>
                <Badge tone={balance.remaining > 0 ? 'neutral' : 'warning'}>{balance.remaining} left</Badge>
              </div>
              <p className="num mt-3 text-[24px] font-semibold leading-none text-ink">
                {balance.used}
                <span className="text-[13px] font-normal text-muted"> / {balance.allocated} used</span>
              </p>
              <Progress
                value={percent}
                tone={percent < 25 ? 'warning' : 'accent'}
                label={`${balance.type} leave remaining`}
                className="mt-3"
              />
              <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.07em] text-faint">
                {balance.pending} pending · {balance.remaining} remaining
              </p>
            </article>
          );
        })}
      </section>

      {/* Requests */}
      <section>
        <ViewTabs
          options={[
            { value: 'All', label: 'All requests', count: requests.data.length },
            ...STATUS_TABS.slice(1).map((status) => ({
              value: status as LeaveStatus,
              label: status,
              count: requests.data.filter((request) => request.status === status).length,
            })),
          ]}
          value={statusTab}
          onChange={setStatusTab}
        />

        {filtered.length === 0 ? (
          <div className="surface-card">
            <EmptyState
              icon={<CalendarRange className="h-5 w-5" aria-hidden="true" />}
              title={statusTab === 'All' ? 'No leave requests yet' : `No ${statusTab.toLowerCase()} requests`}
              description="When you apply for leave, your requests and their approval progress appear here."
              action={
                <Button variant="accent" onClick={openApply}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Apply for leave
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {filtered.map((request) => (
              <li key={request.id}>
                <article className="surface-card flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-semibold text-ink">{request.type} leave</p>
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-faint">{request.id}</span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-muted">
                        {formatDateShort(request.startDate)} – {formatDateShort(request.endDate)} · {request.days} working day(s)
                      </p>
                    </div>
                    <LeaveStatusBadge status={request.status} />
                  </div>
                  <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-2">{request.reason}</p>
                  {request.managerComment ? (
                    <p className="rounded-xl bg-surface-2 px-3 py-2 text-[11.5px] leading-relaxed text-muted">
                      <span className="font-medium text-ink-2">Manager: </span>
                      {request.managerComment}
                    </p>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <Button variant="secondary" size="sm" onClick={() => setSelected(request)}>
                      View details
                    </Button>
                    {request.status === 'Pending' && permissions.cancelLeave ? (
                      <Button variant="danger" size="sm" onClick={() => setCancelTarget(request)}>
                        Cancel request
                      </Button>
                    ) : null}
                    <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.07em] text-faint">
                      Submitted {formatDayMonth(request.submittedAt)}
                    </span>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Apply modal */}
      <Modal
        open={applyOpen}
        onClose={closeApply}
        title="Apply for leave"
        description="Your manager reviews the request first. People Operations then records it."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeApply} disabled={applyLeave.isPending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="employee-leave-form" loading={applyLeave.isPending}>
              Submit request
            </Button>
          </>
        }
      >
        <form id="employee-leave-form" onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Leave type" htmlFor="leave-type" required>
              <Select
                id="leave-type"
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value as LeaveType })}
              >
                {LEAVE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type} leave
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Start date" htmlFor="leave-start" required error={errors.startDate}>
              <Input
                id="leave-start"
                type="date"
                value={form.startDate}
                onChange={(event) => setForm({ ...form, startDate: event.target.value })}
              />
            </Field>
            <Field label="End date" htmlFor="leave-end" required error={errors.endDate}>
              <Input
                id="leave-end"
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(event) => setForm({ ...form, endDate: event.target.value })}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
              <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Working days: {workingDays}
            </span>
            {selectedBalance ? (
              <span className={cn('text-muted', selectedBalance.remaining < workingDays && 'text-danger')}>
                {selectedBalance.type} balance: {selectedBalance.remaining} day(s) remaining
              </span>
            ) : null}
          </div>

          <Field label="Reason" htmlFor="leave-reason" required error={errors.reason}>
            <Textarea
              id="leave-reason"
              value={form.reason}
              onChange={(event) => setForm({ ...form, reason: event.target.value })}
              placeholder="Give a short reason for your request."
              rows={3}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Contact during leave"
              htmlFor="leave-contact"
              hint="Optional phone number for urgent questions."
              error={errors.contactDuringLeave}
            >
              <Input
                id="leave-contact"
                type="tel"
                value={form.contactDuringLeave}
                onChange={(event) => setForm({ ...form, contactDuringLeave: event.target.value })}
              />
            </Field>
            <Field label="Supporting document" htmlFor="leave-document" hint="Optional file name, for example a medical certificate.">
              <Input
                id="leave-document"
                value={form.documentName}
                onChange={(event) => setForm({ ...form, documentName: event.target.value })}
                placeholder="medical-certificate.pdf"
              />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Detail drawer */}
      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        eyebrow={selected?.id}
        title={selected ? `${selected.type} leave request` : 'Leave request'}
        footer={
          selected?.status === 'Pending' && permissions.cancelLeave ? (
            <Button variant="danger" onClick={() => setCancelTarget(selected)}>
              Cancel request
            </Button>
          ) : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] text-muted">Current status</p>
              <LeaveStatusBadge status={selected.status} />
            </div>

            <dl>
              <InfoRow label="Leave type">{selected.type}</InfoRow>
              <InfoRow label="From">{formatDateShort(selected.startDate)}</InfoRow>
              <InfoRow label="To">{formatDateShort(selected.endDate)}</InfoRow>
              <InfoRow label="Working days">{selected.days}</InfoRow>
              <InfoRow label="Submitted">{formatDateShort(selected.submittedAt)}</InfoRow>
              <InfoRow label="Contact during leave">{selected.contactDuringLeave || '—'}</InfoRow>
              <InfoRow label="Document">{selected.documentName || '—'}</InfoRow>
            </dl>

            <div>
              <p className="eyebrow mb-1.5">Reason</p>
              <p className="rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink-2">
                {selected.reason}
              </p>
            </div>

            {selected.managerComment ? (
              <div>
                <p className="eyebrow mb-1.5">Manager comment</p>
                <p className="rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink-2">
                  {selected.managerComment}
                </p>
              </div>
            ) : null}

            <div>
              <p className="eyebrow mb-3">Approval progress</p>
              <ol className="space-y-3">
                {selected.approval.map((step, index) => (
                  <li key={`${step.label}-${index}`} className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                        STEP_TONE[step.state],
                      )}
                    >
                      {step.state === 'done' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : step.state === 'rejected' ? (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-[12.5px] font-medium text-ink">{step.label}</p>
                        <span className="font-mono text-[10px] text-faint">
                          {step.date ? formatDateShort(step.date) : step.state === 'current' ? 'In review' : 'Pending'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-muted">{step.actor}</p>
                      {step.comment ? <p className="mt-1 text-[12px] text-ink-2">“{step.comment}”</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel leave request"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.id} (${cancelTarget.type} leave, ${formatDateShort(cancelTarget.startDate)} – ${formatDateShort(cancelTarget.endDate)})? The days return to your balance.`
            : ''
        }
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        danger
        loading={cancelLeave.isPending}
        onConfirm={confirmCancel}
        onClose={() => {
          if (!cancelLeave.isPending) setCancelTarget(null);
        }}
      />
    </div>
  );
}
