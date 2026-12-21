import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  CircleHelp,
  Clock,
  LifeBuoy,
  MessageSquarePlus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Button, Drawer, Field, Input, Modal, Select, Textarea } from '@/components/ui/primitives';
import { DataTable, InfoRow, StatTile, type Column } from '@/components/ui/table';
import { useCreateSupportTicket, useSupportTickets } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { PageSkeleton, QueryError, TicketStatusBadge } from '../components/shared';
import { formatDateShort } from '../lib/dates';
import type { SupportTicket, SupportTicketInput, TicketCategory, TicketPriority } from '../types';

const CATEGORIES: TicketCategory[] = ['HR', 'Payroll', 'Attendance', 'IT', 'General'];
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

interface TicketFormState {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  description: string;
  attachmentName: string;
}

function emptyForm(): TicketFormState {
  return { subject: '', category: 'HR', priority: 'Medium', description: '', attachmentName: '' };
}

export function EmployeeSupportPage() {
  const tickets = useSupportTickets();
  const createTicket = useCreateSupportTicket();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<TicketFormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const all = tickets.data ?? [];
  const selected = useMemo(() => all.find((ticket) => ticket.id === selectedId) ?? null, [all, selectedId]);

  if (tickets.isLoading) return <PageSkeleton cards={4} />;
  if (tickets.isError || !tickets.data) {
    return <QueryError message={employeeErrorMessage(tickets.error)} onRetry={() => void tickets.refetch()} />;
  }

  const openCount = all.filter((ticket) => ticket.status === 'Open' || ticket.status === 'In Progress' || ticket.status === 'Waiting for Response').length;
  const resolved = all.filter((ticket) => ticket.status === 'Resolved' || ticket.status === 'Closed').length;

  const openCreate = () => {
    setForm(emptyForm());
    setErrors({});
    if (fileRef.current) fileRef.current.value = '';
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (createTicket.isPending) return;
    setCreateOpen(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.subject.trim().length < 3) next.subject = 'Add a subject for your request.';
    if (form.description.trim().length < 10) next.description = 'Describe the issue in at least 10 characters.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const input: SupportTicketInput = {
      subject: form.subject.trim(),
      category: form.category,
      priority: form.priority,
      description: form.description.trim(),
      attachmentName: form.attachmentName.trim() || undefined,
    };
    createTicket.mutate(input, {
      onSuccess: (ticket) => {
        toast.success('Support request created', { description: `${ticket.id} · ${ticket.subject}` });
        setCreateOpen(false);
        setSelectedId(ticket.id);
      },
      onError: (error) => toast.error('Could not create request', { description: employeeErrorMessage(error) }),
    });
  };

  const columns: Column<SupportTicket>[] = [
    {
      key: 'subject',
      header: 'Request',
      sortValue: (row) => row.subject,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.subject}</p>
          <p className="mt-0.5 font-mono text-[10px] text-faint">
            {row.id} · {row.category}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (row) => row.priority,
      render: (row) => (
        <span
          className={cn(
            'text-[12px] font-medium',
            row.priority === 'Urgent' ? 'text-danger' : row.priority === 'High' ? 'text-warning' : 'text-ink-2',
          )}
        >
          {row.priority}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <TicketStatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortValue: (row) => row.createdAt,
      render: (row) => formatDateShort(row.createdAt),
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      sortValue: (row) => row.updatedAt,
      render: (row) => formatDateShort(row.updatedAt),
    },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Help centre
          </>
        }
        title="Help and Support"
        description="Ask People Operations or IT for help. Every request is tracked and you can follow its status here."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" /> New request
          </Button>
        }
      />

      <section className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Open requests"
          value={openCount}
          hint="Waiting for a reply or in progress"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={openCount > 0 ? 'warning' : 'success'}
        />
        <StatTile
          label="Resolved"
          value={resolved}
          hint="Closed or resolved"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <StatTile
          label="Total requests"
          value={all.length}
          hint="All time"
          icon={<LifeBuoy className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        <StatTile
          label="Response time"
          value="< 1 day"
          hint="Typical for HR and IT requests"
          icon={<CircleHelp className="h-4 w-4" aria-hidden="true" />}
          tone="info"
        />
      </section>

      <section>
        <div className="mb-3">
          <p className="eyebrow">Your requests</p>
          <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Support tickets</h2>
        </div>
        <DataTable
          rows={all}
          columns={columns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.subject} ${row.category} ${row.description} ${row.status}`}
          placeholder="Search by subject, ID or category…"
          pageSize={8}
          initialSort={{ key: 'createdAt', direction: 'desc' }}
          onRowClick={(row) => setSelectedId(row.id)}
          emptyTitle="No support requests yet"
          emptyDescription="Create a request if you need help from HR, Payroll, IT or Attendance."
          toolbar={
            <Button variant="accent" size="sm" onClick={openCreate}>
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" /> New request
            </Button>
          }
        />
      </section>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        Never include passwords, full card numbers or other secrets in a support request. For a lost device or security
        concern, choose the IT category and set the priority to Urgent.
      </p>

      <Modal
        open={createOpen}
        onClose={closeCreate}
        title="New support request"
        description="Describe the issue clearly. You can follow the status from this page."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeCreate} disabled={createTicket.isPending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="employee-support-form" loading={createTicket.isPending}>
              Submit request
            </Button>
          </>
        }
      >
        <form id="employee-support-form" onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Subject" htmlFor="support-subject" required error={errors.subject}>
            <Input
              id="support-subject"
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
              placeholder="Short summary of the issue"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="support-category" required>
              <Select
                id="support-category"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as TicketCategory })}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="support-priority" required>
              <Select
                id="support-priority"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value as TicketPriority })}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Description" htmlFor="support-description" required error={errors.description}>
            <Textarea
              id="support-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="What happened? What did you expect? Add dates or reference numbers if they help."
              rows={4}
            />
          </Field>
          <Field label="Attachment" htmlFor="support-attachment" hint="Optional. Choose a file to include with your request.">
            <input
              ref={fileRef}
              id="support-attachment"
              type="file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setForm({ ...form, attachmentName: file.name });
              }}
              className="block w-full cursor-pointer rounded-xl border border-dashed border-line bg-surface-2/60 px-3.5 py-3 text-[12.5px] text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-white"
            />
          </Field>
        </form>
      </Modal>

      <Drawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        eyebrow={selected?.id}
        title={selected?.subject ?? 'Support request'}
        footer={
          <Button variant="secondary" onClick={() => setSelectedId(null)}>
            Close
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <TicketStatusBadge status={selected.status} />
              <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-faint">{selected.category}</span>
            </div>

            <dl>
              <InfoRow label="Ticket ID">
                <span className="font-mono">{selected.id}</span>
              </InfoRow>
              <InfoRow label="Category">{selected.category}</InfoRow>
              <InfoRow label="Priority">{selected.priority}</InfoRow>
              <InfoRow label="Created">{formatDateShort(selected.createdAt)}</InfoRow>
              <InfoRow label="Last updated">{formatDateShort(selected.updatedAt)}</InfoRow>
              <InfoRow label="Attachment">{selected.attachmentName || '—'}</InfoRow>
            </dl>

            <div>
              <p className="eyebrow mb-1.5">Description</p>
              <p className="whitespace-pre-line rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink-2">
                {selected.description}
              </p>
            </div>

            <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
              {selected.status === 'Resolved' || selected.status === 'Closed'
                ? 'This request is closed. Create a new request if the issue comes back.'
                : 'The support team will update this request. You receive a notification when the status changes.'}
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
