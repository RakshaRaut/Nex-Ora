import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  FileText,
  Megaphone,
  ReceiptText,
  Timer,
  ClipboardList,
  Settings2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, Select } from '@/components/ui/primitives';
import { ViewTabs } from '@/components/ui/table';
import {
  useEmployeeNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { PageSkeleton, QueryError } from '../components/shared';
import { formatDateShort } from '../lib/dates';
import type { EmployeeNotification, EmployeeNotificationCategory } from '../types';

const CATEGORY_ICON: Record<EmployeeNotificationCategory, typeof Bell> = {
  Attendance: Timer,
  Leave: CalendarDays,
  Payroll: ReceiptText,
  Tasks: ClipboardList,
  Announcements: Megaphone,
  Documents: FileText,
  Meetings: CalendarDays,
  System: Settings2,
};

const CATEGORIES: (EmployeeNotificationCategory | 'All')[] = [
  'All',
  'Attendance',
  'Leave',
  'Payroll',
  'Tasks',
  'Announcements',
  'Documents',
  'Meetings',
  'System',
];

export function EmployeeNotificationsPage() {
  const navigate = useNavigate();
  const notifications = useEmployeeNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [category, setCategory] = useState<EmployeeNotificationCategory | 'All'>('All');

  const all = notifications.data ?? [];

  const visible = useMemo(() => {
    return all
      .filter((item) => (tab === 'unread' ? !item.read : true))
      .filter((item) => (category === 'All' ? true : item.category === category));
  }, [all, tab, category]);

  if (notifications.isLoading) return <PageSkeleton cards={3} />;
  if (notifications.isError || !notifications.data) {
    return (
      <QueryError message={employeeErrorMessage(notifications.error)} onRetry={() => void notifications.refetch()} />
    );
  }

  const unreadCount = all.filter((item) => !item.read).length;

  const openNotification = (item: EmployeeNotification) => {
    if (!item.read) {
      markRead.mutate(item.id, {
        onError: (error) => toast.error('Could not mark as read', { description: employeeErrorMessage(error) }),
      });
    }
    if (item.href) navigate(item.href);
  };

  const readOne = (item: EmployeeNotification) => {
    markRead.mutate(item.id, {
      onSuccess: () => toast.success('Marked as read', { description: item.title }),
      onError: (error) => toast.error('Could not mark as read', { description: employeeErrorMessage(error) }),
    });
  };

  const readAll = () => {
    markAllRead.mutate(undefined, {
      onSuccess: (result) => toast.success('All notifications marked as read', { description: `${result.updated} update(s) changed.` }),
      onError: (error) => toast.error('Could not update notifications', { description: employeeErrorMessage(error) }),
    });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Inbox
          </>
        }
        title="Notifications"
        description="Updates about your attendance, leave, pay, tasks, documents and company news."
        actions={
          <Button variant="secondary" onClick={readAll} disabled={unreadCount === 0 || markAllRead.isPending} loading={markAllRead.isPending}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all as read
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <ViewTabs
          options={[
            { value: 'all', label: 'All', count: all.length },
            { value: 'unread', label: 'Unread', count: unreadCount },
          ]}
          value={tab}
          onChange={setTab}
        />
        <Select
          value={category}
          onChange={(event) => setCategory(event.target.value as EmployeeNotificationCategory | 'All')}
          aria-label="Filter notifications by category"
          className="mb-4 w-52"
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item === 'All' ? 'All categories' : item}
            </option>
          ))}
        </Select>
      </div>

      {visible.length === 0 ? (
        <div className="surface-card">
          <EmptyState
            icon={<Bell className="h-5 w-5" aria-hidden="true" />}
            title={tab === 'unread' ? 'No unread notifications' : 'No notifications found'}
            description={
              tab === 'unread'
                ? 'You are all caught up. Switch to All to review earlier updates.'
                : 'Try another category to see more notifications.'
            }
          />
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((item) => {
            const Icon = CATEGORY_ICON[item.category];
            return (
              <li key={item.id}>
                <article
                  className={cn(
                    'surface-card flex items-start gap-3.5 p-4 sm:p-5',
                    !item.read && 'border-accent/30 bg-accent-soft/20',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      item.read ? 'bg-surface-2 text-muted' : 'bg-accent-soft text-accent',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => openNotification(item)}
                      className="block w-full text-left"
                    >
                      <span className="flex flex-wrap items-start gap-2">
                        <span className={cn('text-[13px] leading-snug', item.read ? 'text-ink-2' : 'font-semibold text-ink')}>
                          {item.title}
                        </span>
                        {!item.read ? (
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />
                        ) : null}
                      </span>
                      <span className="mt-1 block text-[12.5px] leading-relaxed text-muted">{item.body}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.07em] text-faint">
                        <Badge tone="neutral">{item.category}</Badge>
                        <span>{item.time}</span>
                        <span>·</span>
                        <span>{formatDateShort(item.createdAt)}</span>
                      </span>
                    </button>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {!item.read ? (
                      <button
                        type="button"
                        onClick={() => readOne(item)}
                        disabled={markRead.isPending}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Mark read
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-faint">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Read
                      </span>
                    )}
                    {item.href ? (
                      <button
                        type="button"
                        onClick={() => openNotification(item)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 hover:text-accent"
                      >
                        <BellRing className="h-3 w-3" aria-hidden="true" /> Open
                      </button>
                    ) : null}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
