import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  ClipboardList,
  Factory,
  Landmark,
  LogOut,
  Menu,
  Moon,
  Package,
  Search,
  Settings2,
  ShoppingCart,
  Sparkles,
  Sun,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { normalizeApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAppStore, useCurrentOrg } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { DEMO_ORGS } from '@/data/demo';
import { getBreadcrumbs } from '@/constants/navigation';
import type { NotificationCategory, NotificationItem } from '@/types';
import { Avatar, Badge, IconButton, Modal } from '@/components/ui/primitives';
import { Kbd, LogoMark } from '@/components/common';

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

export function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const {
    theme,
    toggleTheme,
    toggleSidebar,
    setMobileNav,
    setCommandOpen,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    orgId,
    setOrgId,
  } = useAppStore();
  const org = useCurrentOrg();
  const [openMenu, setOpenMenu] = useState<'notifications' | 'user' | 'org' | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const unread = notifications.filter((n) => !n.read).length;
  const crumbs = getBreadcrumbs(location.pathname, location.search);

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

  const openNotification = (notification: NotificationItem) => {
    markNotificationRead(notification.id);
    setOpenMenu(null);
    if (notification.href) navigate(notification.href);
  };

  const selectOrg = (id: string) => {
    setOpenMenu(null);
    if (id === orgId) return;
    setOrgId(id);
    const next = DEMO_ORGS.find((item) => item.id === id);
    toast.success(`Switched to ${next?.name}`, { description: 'Demo workspace · sample data stays the same across organizations.' });
    navigate('/');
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

  return (
    <header ref={headerRef} className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-7">
        {/* Mobile menu */}
        <IconButton label="Open navigation" variant="secondary" onClick={() => setMobileNav(true)} className="lg:hidden">
          <Menu className="h-4 w-4" />
        </IconButton>
        {/* Desktop sidebar toggle */}
        <IconButton label="Toggle sidebar" variant="ghost" onClick={toggleSidebar} className="hidden lg:inline-flex">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16" />
          </svg>
        </IconButton>

        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1.5 text-[12.5px]">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li
                  key={`${crumb.label}-${index}`}
                  className={cn('min-w-0 items-center gap-1.5', last ? 'flex' : 'hidden sm:flex')}
                >
                  {index > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" /> : null}
                  {last || !crumb.to ? (
                    <span aria-current={last ? 'page' : undefined} className={cn('truncate', last ? 'font-medium text-ink' : 'text-muted')}>
                      {crumb.label}
                    </span>
                  ) : (
                    <Link to={crumb.to} className="truncate text-muted transition-colors hover:text-ink">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Global search trigger */}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="hidden h-9 w-52 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-[12.5px] text-faint transition-all hover:border-line-strong hover:text-muted md:flex xl:w-64"
          aria-label="Open global search"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">Search anything…</span>
          <Kbd>⌘K</Kbd>
        </button>
        <IconButton label="Search" variant="ghost" onClick={() => setCommandOpen(true)} className="md:hidden">
          <Search className="h-[18px] w-[18px]" />
        </IconButton>

        {/* AI shortcut */}
        <Link
          to="/ai"
          onClick={() => setOpenMenu(null)}
          className="hidden h-9 items-center gap-1.5 rounded-xl bg-nav px-3 text-[12.5px] font-medium text-white shadow-[0_8px_20px_-12px_rgba(11,17,34,0.7)] transition-transform hover:-translate-y-px active:scale-95 xl:inline-flex"
        >
          <Sparkles className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
          Ask Nexora
        </Link>

        {/* Organization selector */}
        <div className="relative hidden 2xl:block">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'org' ? null : 'org')}
            aria-expanded={openMenu === 'org'}
            aria-haspopup="listbox"
            className="flex h-9 max-w-[190px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-line-strong"
          >
            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
            <span className="truncate">{org.name}</span>
            <ChevronsUpDown className="h-3 w-3 shrink-0 text-faint" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {openMenu === 'org' ? (
              <Dropdown className="w-72">
                <p className="px-2.5 pb-1.5 pt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">Switch organization</p>
                {DEMO_ORGS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={item.id === orgId}
                    onClick={() => selectOrg(item.id)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-3 font-mono text-[9px] font-semibold text-ink-2">
                      {item.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-ink">{item.name}</span>
                      <span className="block truncate text-[10.5px] text-muted">{item.industry}</span>
                    </span>
                    {item.id === orgId ? <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> : null}
                  </button>
                ))}
              </Dropdown>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1">
          {/* Theme */}
          <IconButton label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="h-[17px] w-[17px]" /> : <Sun className="h-[17px] w-[17px]" />}
          </IconButton>

          {/* Help */}
          <IconButton label="Help and keyboard shortcuts" onClick={() => setHelpOpen(true)} className="hidden sm:inline-flex">
            <CircleHelp className="h-[17px] w-[17px]" />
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
                      <p className="mt-0.5 text-[11px] text-muted">{unread ? `${unread} unread updates` : 'You’re all caught up'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        markAllNotificationsRead();
                        toast.success('All notifications marked as read');
                      }}
                      disabled={unread === 0}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent transition-opacity hover:underline disabled:opacity-40"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                    </button>
                  </div>
                  <div className="max-h-[360px] overflow-y-auto p-1.5">
                    {recentNotifications.map((notification) => {
                      const style = CATEGORY_STYLE[notification.category];
                      const Icon = style.icon;
                      return (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => openNotification(notification)}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2',
                            !notification.read && 'bg-accent-soft/35',
                          )}
                        >
                          <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]', style.className)}>
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start gap-2">
                              <span className={cn('line-clamp-2 text-[12.5px] leading-snug', notification.read ? 'text-ink-2' : 'font-medium text-ink')}>
                                {notification.title}
                              </span>
                              {!notification.read ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-label="Unread" /> : null}
                            </span>
                            <span className="mt-1 block font-mono text-[9.5px] uppercase tracking-[0.06em] text-faint">
                              {notification.category} · {notification.time}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="border-t border-line p-1.5">
                    <Link
                      to="/notifications"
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
              <Avatar name={user.name} size="sm" color="#172554" />
              <span className="hidden text-left xl:block">
                <span className="block max-w-[110px] truncate text-[12px] font-medium leading-tight text-ink">{user.name}</span>
                <span className="block max-w-[110px] truncate text-[10px] text-muted">{user.role}</span>
              </span>
            </button>
            <AnimatePresence>
              {openMenu === 'user' ? (
                <Dropdown className="w-64" ariaLabel="User menu" role="menu">
                  <div className="flex items-center gap-3 border-b border-line px-3.5 pb-3 pt-2">
                    <Avatar name={user.name} size="md" color="#172554" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-[11px] text-muted">{user.email}</p>
                      <Badge tone="accent" className="mt-1.5">{user.role}</Badge>
                    </div>
                  </div>
                  <div className="py-1">
                    <MenuItem icon={UserRound} label="My profile" onClick={() => { setOpenMenu(null); navigate('/settings?tab=profile'); }} />
                    <MenuItem icon={Settings2} label="Account settings" onClick={() => { setOpenMenu(null); navigate('/settings?tab=profile'); }} />
                    <MenuItem icon={Building2} label="Organization settings" onClick={() => { setOpenMenu(null); navigate('/settings?tab=organization'); }} />
                    <MenuItem icon={ChevronsUpDown} label="Switch organization" onClick={() => setOpenMenu('org')} />
                  </div>
                  <div className="border-t border-line py-1">
                    <MenuItem icon={LogOut} label="Log out" danger onClick={handleLogout} />
                  </div>
                </Dropdown>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Help & shortcuts"
        description="A few shortcuts to move through Nexora faster."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => { setHelpOpen(false); setCommandOpen(true); }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" /> Open global search
            </button>
            <Link
              to="/ai"
              onClick={() => setHelpOpen(false)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[13px] font-medium text-canvas transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Ask Nexora AI
            </Link>
          </>
        }
      >
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl border border-line">
            {[
              { keys: ['⌘', 'K'], label: 'Open global search' },
              { keys: ['Esc'], label: 'Close dialogs, menus and panels' },
              { keys: ['Enter'], label: 'Send an AI message (Shift + Enter for a new line)' },
              { keys: ['Tab'], label: 'Move through interactive elements' },
            ].map((row, i) => (
              <div key={row.label} className={cn('flex items-center justify-between gap-4 px-4 py-3 text-[13px]', i > 0 && 'border-t border-line')}>
                <span className="text-ink-2">{row.label}</span>
                <span className="flex shrink-0 gap-1">
                  {row.keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4">
            <LogoMark size={32} />
            <div>
              <p className="text-[13px] font-semibold text-ink">You’re exploring a demo workspace</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                Records come from a local demo dataset so every screen is explorable without a backend. AI responses and actions are simulated in the browser and clearly labelled. Connect the NestJS API with <code className="rounded bg-surface-3 px-1 py-0.5 font-mono text-[11px]">VITE_USE_DEMO_DATA=false</code>.
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </header>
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
