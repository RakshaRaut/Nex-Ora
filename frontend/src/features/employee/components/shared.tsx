import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge, Button, Modal, Skeleton } from '@/components/ui/primitives';
import type {
  AnnouncementPriority,
  AttendanceStatus,
  DocumentStatus,
  LeaveStatus,
  PaymentStatus,
  TaskPriority,
  TaskStatus,
  TicketStatus,
} from '../types';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'lime' | 'dark';

function DotBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const dot: Record<Tone, string> = {
    neutral: 'bg-faint',
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-info',
    lime: 'bg-lime',
    dark: 'bg-white',
  };
  return (
    <Badge tone={tone}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot[tone])} aria-hidden="true" />
      {children}
    </Badge>
  );
}

const ATTENDANCE_TONE: Record<AttendanceStatus, Tone> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  Leave: 'info',
  Holiday: 'accent',
  Weekend: 'neutral',
  Remote: 'info',
  'Not marked': 'neutral',
};

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  return <DotBadge tone={ATTENDANCE_TONE[status]}>{status}</DotBadge>;
}

const LEAVE_TONE: Record<LeaveStatus, Tone> = {
  Draft: 'neutral',
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Cancelled: 'neutral',
};

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return <DotBadge tone={LEAVE_TONE[status]}>{status}</DotBadge>;
}

const TASK_TONE: Record<TaskStatus, Tone> = {
  'To Do': 'neutral',
  'In Progress': 'info',
  'Under Review': 'warning',
  Completed: 'success',
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <DotBadge tone={TASK_TONE[status]}>{status}</DotBadge>;
}

const PRIORITY_TONE: Record<TaskPriority, Tone> = {
  Low: 'neutral',
  Medium: 'info',
  High: 'warning',
  Urgent: 'danger',
};

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{priority}</Badge>;
}

const DOC_TONE: Record<DocumentStatus, Tone> = {
  'Pending Review': 'warning',
  Verified: 'success',
  Rejected: 'danger',
  Expired: 'neutral',
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return <DotBadge tone={DOC_TONE[status]}>{status}</DotBadge>;
}

const ANNOUNCEMENT_TONE: Record<AnnouncementPriority, Tone> = {
  Normal: 'neutral',
  Important: 'warning',
  Urgent: 'danger',
};

export function AnnouncementPriorityBadge({ priority }: { priority: AnnouncementPriority }) {
  return <Badge tone={ANNOUNCEMENT_TONE[priority]}>{priority}</Badge>;
}

const PAYMENT_TONE: Record<PaymentStatus, Tone> = {
  Paid: 'success',
  Processing: 'info',
  Pending: 'warning',
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <DotBadge tone={PAYMENT_TONE[status]}>{status}</DotBadge>;
}

const TICKET_TONE: Record<TicketStatus, Tone> = {
  Open: 'info',
  'In Progress': 'accent',
  'Waiting for Response': 'warning',
  Resolved: 'success',
  Closed: 'neutral',
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <DotBadge tone={TICKET_TONE[status]}>{status}</DotBadge>;
}

/* --------------------------- Loading / error / empty ------------------------ */

export function QueryError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="surface-card flex flex-col items-center gap-3 px-6 py-10 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-danger-bg text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[14px] font-semibold text-ink">We could not load this data</p>
        <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
        </Button>
      ) : null}
    </div>
  );
}

export function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] rounded-[22px]" />
        ))}
      </div>
      <Skeleton className="h-[320px] rounded-[22px]" />
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[12.5px] leading-relaxed text-muted">
        This action is checked again by the server before it is applied.
      </p>
    </Modal>
  );
}
