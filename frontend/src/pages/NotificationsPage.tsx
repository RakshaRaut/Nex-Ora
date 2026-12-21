import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  CheckCheck,
  Check,
  ClipboardList,
  Factory,
  Landmark,
  Package,
  Search,
  Settings2,
  ShoppingCart,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { NotificationCategory, NotificationItem } from '@/types';
import { PageHeader } from '@/components/common';
import { Badge, Button, EmptyState, IconButton, SearchInput } from '@/components/ui/primitives';
import { StatTile } from '@/components/ui/table';

const CATEGORY_STYLE: Record<NotificationCategory, { icon: typeof Bell; className: string }> = {
  HR: { icon: UsersRound, className: 'bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#7e22ce]/20 dark:text-[#d8b4fe]' },
  Sales: { icon: ShoppingCart, className: 'bg-accent-soft text-accent' },
  Procurement: { icon: ClipboardList, className: 'bg-warning-bg text-warning' },
  Inventory: { icon: Package, className: 'bg-[#dcfce7] text-[#15803d] dark:bg-[#15803d]/20 dark:text-[#86efac]' },
  Finance: { icon: Landmark, className: 'bg-info-bg text-info' },
  Manufacturing: { icon: Factory, className: 'bg-[#e0f2fe] text-[#0369a1] dark:bg-[#0369a1]/20 dark:text-[#7dd3fc]' },
  System: { icon: Settings2, className: 'bg-surface-3 text-muted' },
  'AI Assistant': { icon: Sparkles, className: 'bg-nav text-lime' },
};

const CATEGORIES: NotificationCategory[] = [
  'HR',
  'Sales',
  'Procurement',
  'Inventory',
  'Finance',
  'Manufacturing',
  'System',
  'AI Assistant',
];

function NotificationRow({
  notification,
  onRead,
}: {
  notification: NotificationItem;
  onRead: (notification: NotificationItem) => void;
}) {
  const style = CATEGORY_STYLE[notification.category];
  const Icon = style.icon;
  const content = (
    <>
      <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', style.className)}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-start gap-2">
          <span className={cn('text-[13px] leading-snug', notification.read ? 'text-ink-2' : 'font-semibold text-ink')}>
            {notification.title}
          </span>
          {!notification.read ? (
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" />
          ) : null}
        </span>
        <span className="mt-1 block text-[12px] leading-relaxed text-muted">{notification.body}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.08em] text-faint">
          <Badge tone="neutral">{notification.category}</Badge>
          <span>{notification.time}</span>
        </span>
      </span>
    </>
  );

  return (
    <li
      className={cn(
        'group flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors',
        notification.read
          ? 'border-line bg-surface hover:bg-surface-2/60'
          : 'border-accent/20 bg-accent-soft/35 hover:bg-accent-soft/55',
      )}
    >
      {notification.href ? (
        <Link to={notification.href} onClick={() => onRead(notification)} className="flex min-w-0 flex-1 items-start gap-3">
          {content}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3">{content}</div>
      )}
      <div className="flex shrink-0 items-center gap-1">
        {!notification.read ? (
          <IconButton
            label={`Mark “${notification.title}” as read`}
            variant="secondary"
            className="h-8 w-8 rounded-lg"
            onClick={() => onRead(notification)}
          >
            <Check className="h-3.5 w-3.5" />
          </IconButton>
        ) : null}
        {notification.href ? (
          <Link
            to={notification.href}
            onClick={() => onRead(notification)}
            className="hidden h-8 items-center rounded-lg border border-line bg-surface px-2.5 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink sm:inline-flex"
          >
            Open
          </Link>
        ) : null}
      </div>
    </li>
  );
}

export function NotificationsPage() {
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const markCategoryRead = useAppStore((s) => s.markCategoryRead);

  const [category, setCategory] = useState<'All' | NotificationCategory>('All');
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const unread = notifications.filter((n) => !n.read).length;

  const counts = useMemo(() => {
    const map = new Map<NotificationCategory, { total: number; unread: number }>();
    for (const item of notifications) {
      const current = map.get(item.category) ?? { total: 0, unread: 0 };
      map.set(item.category, { total: current.total + 1, unread: current.unread + (item.read ? 0 : 1) });
    }
    return map;
  }, [notifications]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...notifications]
      .filter((item) => (category === 'All' ? true : item.category === category))
      .filter((item) => (unreadOnly ? !item.read : true))
      .filter((item) => {
        if (!term) return true;
        return `${item.title} ${item.body} ${item.category}`.toLowerCase().includes(term);
      })
      .sort((a, b) => Number(a.read) - Number(b.read));
  }, [notifications, category, unreadOnly, query]);

  const handleOpen = (notification: NotificationItem) => {
    markNotificationRead(notification.id);
  };

  const readAll = () => {
    markAllNotificationsRead();
    toast.success('All notifications marked as read');
  };

  const readCategory = (item: NotificationCategory) => {
    markCategoryRead(item);
    toast.success(`${item} notifications marked as read`);
  };

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Bell className="h-3.5 w-3.5" aria-hidden="true" /> Inbox · Workspace activity
          </>
        }
        title="Stay on top of what needs you."
        description="Low-stock alerts, approvals, invoice exceptions and copilot updates in one place."
        actions={
          <>
            <Link
              to="/settings?tab=profile"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" /> Preferences
            </Link>
            <Button variant="primary" onClick={readAll} disabled={unread === 0}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all read
            </Button>
          </>
        }
      />

      <section aria-label="Notification summary" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile
          label="Unread"
          value={String(unread)}
          hint={unread ? 'Needs your attention' : 'You are all caught up'}
          icon={<Bell className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        <StatTile
          label="Total notifications"
          value={String(notifications.length)}
          hint="Across all categories"
          icon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
          tone="info"
        />
        <StatTile
          label="Categories"
          value={String(counts.size)}
          hint="Areas with recent activity"
          icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          tone="lime"
        />
        <StatTile
          label="Showing"
          value={String(filtered.length)}
          hint={category === 'All' ? 'All categories' : category}
          icon={<Search className="h-4 w-4" aria-hidden="true" />}
          tone="neutral"
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="surface-card min-w-0 p-4 sm:p-5 xl:col-span-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notifications…"
              aria-label="Search notifications"
              className="w-full sm:w-72"
            />
            <button
              type="button"
              role="switch"
              aria-checked={unreadOnly}
              onClick={() => setUnreadOnly((value) => !value)}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border px-3 text-[12.5px] font-medium transition-colors',
                unreadOnly ? 'border-accent/30 bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:text-ink',
              )}
            >
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" /> Unread only
            </button>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<BellOff className="h-5 w-5" aria-hidden="true" />}
              title={query.trim() ? `No matches for “${query.trim()}”` : 'You are all caught up'}
              description={
                query.trim()
                  ? 'Try a shorter search term or switch the category filter.'
                  : 'New alerts and approvals will appear here as they happen.'
              }
              action={
                query.trim() || unreadOnly || category !== 'All' ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('');
                      setUnreadOnly(false);
                      setCategory('All');
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {filtered.map((notification) => (
                <NotificationRow key={notification.id} notification={notification} onRead={handleOpen} />
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-4 xl:col-span-4">
          <section className="surface-card p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Categories</h2>
              {category !== 'All' ? (
                <button
                  type="button"
                  onClick={() => setCategory('All')}
                  className="text-[11.5px] font-medium text-accent transition-colors hover:underline"
                >
                  Show all
                </button>
              ) : null}
            </div>
            <ul className="space-y-1">
              {CATEGORIES.map((item) => {
                const entry = counts.get(item) ?? { total: 0, unread: 0 };
                const style = CATEGORY_STYLE[item];
                const Icon = style.icon;
                const active = category === item;
                return (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => setCategory(active ? 'All' : item)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                        active ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-surface-2',
                      )}
                    >
                      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', style.className)}>
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{item}</span>
                      {entry.unread > 0 ? (
                        <span className="rounded-full bg-accent px-1.5 py-px font-mono text-[9.5px] font-semibold text-white">
                          {entry.unread}
                        </span>
                      ) : null}
                      <span className="font-mono text-[10px] text-muted">{entry.total}</span>
                    </button>
                    {active && entry.unread > 0 ? (
                      <button
                        type="button"
                        onClick={() => readCategory(item)}
                        className="mt-0.5 ml-9 inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-medium text-muted transition-colors hover:text-ink"
                      >
                        <CheckCheck className="h-3 w-3" aria-hidden="true" /> Mark {item} read
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="surface-card p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nav text-lime">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[13px] font-semibold text-ink">Demo notifications</h2>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  Alerts come from the local demo dataset. Read state stays in this session until the NestJS notification
                  API is connected.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
