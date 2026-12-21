import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  Search,
  Settings2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { normalizeApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Avatar, Badge, IconButton, Input, Modal } from '@/components/ui/primitives';
import { Kbd } from '@/components/common';
import { EMPLOYEE_AI_NAV, EMPLOYEE_NAV, EMPLOYEE_ROUTE_TITLES, DEFAULT_EMPLOYEE_PERMISSIONS, canAccess } from '../permissions';
import { useEmployeeNotifications, useMarkAllNotificationsRead, useMarkNotificationRead, useProfile, useAnnouncements, useTasks, useDocuments } from '../hooks/useEmployeeData';
import { formatDateLong } from '../lib/dates';
import { todayISO } from '../lib/dates';
import type { EmployeeNotification } from '../types';

function formatNotificationTime(iso: string): string {
  if (iso === todayISO()) return 'Today';
  return formatDateLong(iso).split(',')[0] ?? iso;
}

export function EmployeeTopbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toggleSidebar, setMobileNav, theme } = useAppStore();
  const authUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: profile } = useProfile();
  const { data: notifications = [] } = useEmployeeNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  const [openMenu, setOpenMenu] = useState<'notifications' | 'user' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const unread = notifications.filter((notification) => !notification.read).length;

  const locationKey = location.pathname + location.search;
  const [lastLocationKey, setLastLocationKey] = useState(locationKey);
  if (lastLocationKey !== locationKey) {
    setLastLocationKey(locationKey);
    if (openMenu) setOpenMenu(null);
  }

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    const onPointer = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [openMenu]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const crumbs = useMemo(() => {
    const base = EMPLOYEE_ROUTE_TITLES[location.pathname] ?? 'Employee portal';
    return [{ label: 'Employee portal', to: '/employee/dashboard' }, { label: base }];
  }, [location.pathname]);

  const openNotification = (notification: EmployeeNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    setOpenMenu(null);
    if (notification.href) navigate(notification.href);
  };

  const handleLogout = async () => {
    setOpenMenu(null);
    try {
      await logout();
    } catch (error: unknown) {
      toast.error(`Signed out locally. ${normalizeApiError(error).message}`);
    }
    navigate('/login');
  };

  const recentNotifications = [...notifications].sort((a, b) => Number(a.read) - Number(b.read)).slice(0, 5);
  const displayName = profile?.name ?? authUser.name;
  const displayRole = profile ? `${profile.designation}` : authUser.title;

  return (
    <header ref={headerRef} className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-7">
        <IconButton label="Open navigation" variant="secondary" onClick={() => setMobileNav(true)} className="lg:hidden">
          <Menu className="h-4 w-4" />
        </IconButton>
        <IconButton label="Toggle sidebar" variant="ghost" onClick={toggleSidebar} className="hidden lg:inline-flex">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16" />
          </svg>
        </IconButton>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 text-[12.5px]">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li key={crumb.label} className={cn('min-w-0 items-center gap-1.5', last ? 'flex' : 'hidden sm:flex')}>
                  {index > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" /> : null}
                  {last ? (
                    <span aria-current="page" className="truncate font-medium text-ink">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link to={crumb.to ?? '/employee/dashboard'} className="truncate text-muted transition-colors hover:text-ink">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <span className="hidden font-mono text-[10.5px] text-muted xl:block">{formatDateLong(todayISO())}</span>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden h-9 w-52 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-[12.5px] text-faint transition-all hover:border-line-strong hover:text-muted md:flex xl:w-60"
          aria-label="Open employee search"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">Search your workspace…</span>
          <Kbd>⌘K</Kbd>
        </button>
        <IconButton label="Search" variant="ghost" onClick={() => setSearchOpen(true)} className="md:hidden">
          <Search className="h-[18px] w-[18px]" />
        </IconButton>

        {permissions.useAssistant ? (
          <Link
            to="/employee/assistant"
            className="hidden h-9 items-center gap-1.5 rounded-xl bg-nav px-3 text-[12.5px] font-medium text-white shadow-[0_8px_20px_-12px_rgba(11,17,34,0.7)] transition-transform hover:-translate-y-px active:scale-95 xl:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-lime" aria-hidden="true" /> Ask Nexora
          </Link>
        ) : null}

        <IconButton
          label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          onClick={() => useAppStore.getState().toggleTheme()}
        >
          {theme === 'light' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[17px] w-[17px]" aria-hidden="true">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[17px] w-[17px]" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
            </svg>
          )}
        </IconButton>

        {/* Notifications */}
        <div className="relative">
          <IconButton
            label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            onClick={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
            aria-expanded={openMenu === 'notifications'}
            aria-haspopup="dialog"
          >
            <Bell className="h-[17px] w-[17px]" />
            {unread > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[8.5px] font-semibold text-white ring-2 ring-canvas">
                {unread}
              </span>
            ) : null}
          </IconButton>
          <AnimatePresence>
            {openMenu === 'notifications' ? (
              <Dropdown className="w-[min(380px,calc(100vw-1.5rem))] p-0" ariaLabel="Notifications">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">Notifications</p>
                    <p className="mt-0.5 text-[11px] text-muted">{unread ? `${unread} unread updates` : 'You are all caught up'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      markAllRead.mutate(undefined, {
                        onSuccess: () => toast.success('All notifications marked as read'),
                      });
                    }}
                    disabled={unread === 0 || markAllRead.isPending}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent transition-opacity hover:underline disabled:opacity-40"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                  </button>
                </div>
                <div className="max-h-[360px] overflow-y-auto p-1.5">
                  {recentNotifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-[12px] text-muted">No notifications yet.</p>
                  ) : (
                    recentNotifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => openNotification(notification)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2',
                          !notification.read && 'bg-accent-soft/35',
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start gap-2">
                            <span className={cn('line-clamp-2 text-[12.5px] leading-snug', notification.read ? 'text-ink-2' : 'font-medium text-ink')}>
                              {notification.title}
                            </span>
                            {!notification.read ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" /> : null}
                          </span>
                          <span className="mt-1 block font-mono text-[9.5px] uppercase tracking-[0.06em] text-faint">
                            {notification.category} · {formatNotificationTime(notification.createdAt)}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-line p-1.5">
                  <Link
                    to="/employee/notifications"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    View all notifications <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Dropdown>
            ) : null}
          </AnimatePresence>
        </div>

        {/* User menu */}
        <div className="relative ml-0.5">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'user' ? null : 'user')}
            aria-expanded={openMenu === 'user'}
            aria-haspopup="menu"
            aria-label="Open user menu"
            className="flex items-center gap-2 rounded-xl p-0.5 pr-1 transition-colors hover:bg-surface-3 sm:pr-2"
          >
            <Avatar name={displayName} size="sm" color="#172554" />
            <span className="hidden text-left xl:block">
              <span className="block max-w-[120px] truncate text-[12px] font-medium leading-tight text-ink">{displayName}</span>
              <span className="block max-w-[120px] truncate text-[10px] text-muted">{displayRole}</span>
            </span>
          </button>
          <AnimatePresence>
            {openMenu === 'user' ? (
              <Dropdown className="w-64" ariaLabel="User menu" role="menu">
                <div className="flex items-center gap-3 border-b border-line px-3.5 pb-3 pt-2">
                  <Avatar name={displayName} size="md" color="#172554" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{displayName}</p>
                    <p className="truncate text-[11px] text-muted">{profile?.workEmail ?? authUser.email}</p>
                    <Badge tone="accent" className="mt-1.5">
                      Employee
                    </Badge>
                  </div>
                </div>
                <div className="py-1">
                  <MenuItem icon={UserRound} label="My profile" onClick={() => { setOpenMenu(null); navigate('/employee/profile'); }} />
                  <MenuItem icon={Settings2} label="Account settings" onClick={() => { setOpenMenu(null); navigate('/employee/settings'); }} />
                  {permissions.viewAdminModules || permissions.switchWorkspace ? (
                    <MenuItem
                      icon={ChevronsUpDown}
                      label="Switch workspace"
                      onClick={() => {
                        setOpenMenu(null);
                        navigate('/');
                        toast.success('Switched to the admin workspace', { description: 'Demo workspace · same organization.' });
                      }}
                    />
                  ) : null}
                </div>
                <div className="border-t border-line py-1">
                  <MenuItem icon={LogOut} label="Log out" danger onClick={handleLogout} />
                </div>
              </Dropdown>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <EmployeeSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function EmployeeSearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data: tasks = [] } = useTasks();
  const { data: announcements = [] } = useAnnouncements();
  const { data: documents = [] } = useDocuments();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const nav = [...EMPLOYEE_NAV, EMPLOYEE_AI_NAV]
      .filter((item) => canAccess(item, permissions))
      .map((item) => ({ title: item.label, subtitle: 'Page', to: item.to }))
      .filter((item) => item.title.toLowerCase().includes(term));
    const taskResults = tasks
      .filter((task) => `${task.title} ${task.description}`.toLowerCase().includes(term))
      .slice(0, 4)
      .map((task) => ({ title: task.title, subtitle: `Task · ${task.status}`, to: '/employee/tasks' }));
    const announcementResults = announcements
      .filter((item) => `${item.title} ${item.body}`.toLowerCase().includes(term))
      .slice(0, 4)
      .map((item) => ({ title: item.title, subtitle: `Announcement · ${item.category}`, to: '/employee/announcements' }));
    const documentResults = documents
      .filter((doc) => `${doc.name} ${doc.category}`.toLowerCase().includes(term))
      .slice(0, 4)
      .map((doc) => ({ title: doc.name, subtitle: `Document · ${doc.category}`, to: '/employee/documents' }));
    return [...nav, ...taskResults, ...announcementResults, ...documentResults].slice(0, 12);
  }, [query, tasks, announcements, documents, permissions]);

  return (
    <Modal open={open} onClose={onClose} title="Search your workspace" description="Find pages, tasks, documents and announcements." size="lg">
      <div className="space-y-4">
        <Input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tasks, documents, announcements or pages…"
          aria-label="Search employee workspace"
        />
        {query.trim() ? (
          results.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[12.5px] text-muted">
              No results for “{query.trim()}”.
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((result) => (
                <li key={`${result.title}-${result.to}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(result.to);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-medium text-ink">{result.title}</span>
                      <span className="block truncate text-[11px] text-muted">{result.subtitle}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="text-[12px] text-muted">Type at least one word. Press Esc to close.</p>
        )}
      </div>
    </Modal>
  );
}

function Dropdown({
  children,
  className,
  ariaLabel,
  role = 'dialog',
}: {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  role?: 'dialog' | 'menu';
}) {
  return (
    <motion.div
      role={role}
      aria-label={ariaLabel}
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'absolute right-0 top-[calc(100%+10px)] z-50 origin-top-right overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-pop',
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger = false,
}: {
  icon: typeof UserRound;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors',
        danger ? 'text-danger hover:bg-danger-bg' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}
