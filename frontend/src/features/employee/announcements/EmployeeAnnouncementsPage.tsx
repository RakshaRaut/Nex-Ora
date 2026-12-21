import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Megaphone, Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Badge, Button, Drawer, EmptyState, Select } from '@/components/ui/primitives';
import { useAnnouncements, useMarkAnnouncementRead } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import {
  AnnouncementPriorityBadge,
  PageSkeleton,
  QueryError,
} from '../components/shared';
import { formatDateLong, formatDateShort } from '../lib/dates';
import type { Announcement, AnnouncementCategory } from '../types';

const CATEGORIES: (AnnouncementCategory | 'All')[] = [
  'All',
  'General',
  'HR',
  'Policy Updates',
  'Events',
  'Holidays',
  'Training',
  'Emergency',
];

export function EmployeeAnnouncementsPage() {
  const announcements = useAnnouncements();
  const markRead = useMarkAnnouncementRead();

  const [category, setCategory] = useState<AnnouncementCategory | 'All'>('All');
  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const all = announcements.data ?? [];
  const selected = useMemo(() => all.find((item) => item.id === selectedId) ?? null, [all, selectedId]);

  const visible = useMemo(() => {
    return all
      .filter((item) => (category === 'All' ? true : item.category === category))
      .filter((item) => (readFilter === 'unread' ? !item.read : true));
  }, [all, category, readFilter]);

  if (announcements.isLoading) return <PageSkeleton cards={3} />;
  if (announcements.isError || !announcements.data) {
    return <QueryError message={employeeErrorMessage(announcements.error)} onRetry={() => void announcements.refetch()} />;
  }

  const unreadCount = all.filter((item) => !item.read).length;

  const markAsRead = (item: Announcement) => {
    if (item.read) return;
    markRead.mutate(item.id, {
      onSuccess: () => toast.success('Marked as read', { description: item.title }),
      onError: (error) => toast.error('Could not update announcement', { description: employeeErrorMessage(error) }),
    });
  };

  const openAnnouncement = (item: Announcement) => {
    setSelectedId(item.id);
    markAsRead(item);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Company news
          </>
        }
        title="Company Announcements"
        description="Updates from People Operations, leadership and teams. Unread announcements are highlighted."
        actions={
          <Button
            variant="secondary"
            disabled={unreadCount === 0}
            onClick={() => setReadFilter(readFilter === 'unread' ? 'all' : 'unread')}
          >
            {readFilter === 'unread' ? 'Show all announcements' : `Show unread only (${unreadCount})`}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Select
          value={category}
          onChange={(event) => setCategory(event.target.value as AnnouncementCategory | 'All')}
          aria-label="Filter announcements by category"
          className="w-56"
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item === 'All' ? 'All categories' : item}
            </option>
          ))}
        </Select>
        <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
          {unreadCount} unread · {all.length} total
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="surface-card">
          <EmptyState
            icon={<Megaphone className="h-5 w-5" aria-hidden="true" />}
            title={readFilter === 'unread' ? 'You are all caught up' : 'No announcements found'}
            description={
              readFilter === 'unread'
                ? 'There are no unread announcements in this category.'
                : 'Try another category to see more company updates.'
            }
            action={
              readFilter === 'unread' ? (
                <Button variant="secondary" onClick={() => setReadFilter('all')}>
                  Show all announcements
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((item) => (
            <li key={item.id}>
              <article
                className={cn(
                  'surface-card p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong',
                  !item.read && 'border-accent/30 bg-accent-soft/20',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openAnnouncement(item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      {!item.read ? <span className="h-2 w-2 rounded-full bg-accent" aria-label="Unread" /> : null}
                      <span className="text-[14.5px] font-semibold leading-snug text-ink hover:text-accent">
                        {item.title}
                      </span>
                    </span>
                    <span className="mt-1.5 block font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                      {item.category} · {item.publishedBy} · {formatDateShort(item.publishedAt)}
                    </span>
                    <span className="mt-2 line-clamp-2 block text-[12.5px] leading-relaxed text-muted">{item.body}</span>
                  </button>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <AnnouncementPriorityBadge priority={item.priority} />
                    {!item.read ? (
                      <button
                        type="button"
                        onClick={() => markAsRead(item)}
                        disabled={markRead.isPending}
                        className="text-[11.5px] font-medium text-accent hover:underline disabled:opacity-50"
                      >
                        Mark as read
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-faint">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Read
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button variant="secondary" size="sm" onClick={() => openAnnouncement(item)}>
                    Read announcement
                  </Button>
                  {item.attachments.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-faint">
                      <Paperclip className="h-3 w-3" aria-hidden="true" />
                      {item.attachments.length} attachment(s)
                    </span>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `${selected.category} · ${formatDateLong(selected.publishedAt)}` : 'Announcement'}
        title={selected?.title ?? 'Announcement'}
        footer={
          <Button variant="secondary" onClick={() => setSelectedId(null)}>
            Close
          </Button>
        }
        // Navigation between announcements inside the drawer
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <AnnouncementPriorityBadge priority={selected.priority} />
              <Badge tone="neutral">{selected.category}</Badge>
              <span className="font-mono text-[10px] text-faint">{selected.id}</span>
            </div>

            <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{selected.body}</p>

            <dl className="rounded-2xl border border-line bg-surface-2/60 px-4 py-1">
              <div className="flex items-center justify-between gap-4 border-b border-line/70 py-2.5 text-[12.5px]">
                <dt className="text-muted">Published by</dt>
                <dd className="font-medium text-ink">{selected.publishedBy}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5 text-[12.5px]">
                <dt className="text-muted">Published on</dt>
                <dd className="font-medium text-ink">{formatDateShort(selected.publishedAt)}</dd>
              </div>
            </dl>

            {selected.attachments.length > 0 ? (
              <div>
                <p className="eyebrow mb-2">Attachments</p>
                <ul className="space-y-1.5">
                  {selected.attachments.map((file) => (
                    <li
                      key={file.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-[12.5px]"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                        <span className="truncate text-ink-2">{file.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-faint">{file.size}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11.5px] text-muted">
                  Attachments are shared by the publisher. Contact the publisher if a file does not open.
                </p>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={all.findIndex((item) => item.id === selected.id) <= 0}
                onClick={() => {
                  const index = all.findIndex((item) => item.id === selected.id);
                  if (index > 0) openAnnouncement(all[index - 1]);
                }}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Newer
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={all.findIndex((item) => item.id === selected.id) >= all.length - 1}
                onClick={() => {
                  const index = all.findIndex((item) => item.id === selected.id);
                  if (index >= 0 && index < all.length - 1) openAnnouncement(all[index + 1]);
                }}
              >
                Older <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
