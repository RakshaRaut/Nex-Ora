import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { Avatar } from '@/components/ui/primitives';
import { Logo } from '@/components/common';
import { EMPLOYEE_AI_NAV, EMPLOYEE_NAV, canAccess, type EmployeeNavItem } from '../permissions';
import { useProfile } from '../hooks/useEmployeeData';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';

const SECTIONS: EmployeeNavItem['section'][] = ['Work', 'Personal', 'Company', 'Help'];

function SidebarInner({
  collapsed,
  mobile = false,
  onNavigate,
}: {
  collapsed: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const location = useLocation();
  const { toggleSidebar, setMobileNav } = useAppStore();
  const { data: profile } = useProfile();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  const items = [...EMPLOYEE_NAV, EMPLOYEE_AI_NAV].filter((item) => canAccess(item, permissions));

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand */}
      <div className={cn('flex h-16 shrink-0 items-center justify-between px-5', collapsed && 'justify-center px-3')}>
        <Link to="/employee/dashboard" onClick={onNavigate} aria-label="Nexora employee home" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-lime">
          <Logo collapsed={collapsed} />
        </Link>
        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileNav(false)}
            aria-label="Close navigation"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-nav-muted hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Employee profile summary */}
      <div className={cn('shrink-0', collapsed ? 'px-3 pb-3' : 'px-3 pb-3')}>
        {profile ? (
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.04]',
              collapsed ? 'justify-center p-2' : 'px-2.5 py-2.5',
            )}
            title={collapsed ? `${profile.name} · ${profile.id}` : undefined}
          >
            <Avatar name={profile.name} size="sm" color="#4f46e5" className="ring-nav" />
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium leading-tight text-white">{profile.name}</p>
                <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.09em] text-nav-muted">
                  {profile.id} · {profile.department}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <div className={cn('rounded-xl border border-white/[0.07] bg-white/[0.04]', collapsed ? 'h-11' : 'h-14')} aria-hidden="true" />
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Employee navigation" className={cn('no-scrollbar min-h-0 flex-1 overflow-y-auto pb-4', collapsed ? 'px-3' : 'px-3')}>
        {SECTIONS.map((section, sectionIndex) => {
          const sectionItems = items.filter((item) => item.section === section);
          if (sectionItems.length === 0) return null;
          return (
            <div key={section} className={cn(sectionIndex > 0 && 'mt-5')}>
              {!collapsed ? (
                <p className="mb-1.5 px-3 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-nav-muted/65">
                  {section}
                </p>
              ) : sectionIndex > 0 ? (
                <div className="mx-auto mb-3 h-px w-8 bg-white/[0.08]" aria-hidden="true" />
              ) : null}
              <ul className="space-y-0.5">
                {sectionItems.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                  return (
                    <li key={item.key}>
                      <Link
                        to={item.to}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group relative flex items-center rounded-[11px] text-[13px] font-medium transition-colors',
                          collapsed ? 'h-10 w-full justify-center' : 'gap-2.5 px-3.5 py-2.5',
                          active ? 'bg-white/[0.085] text-white' : 'text-nav-muted hover:bg-white/[0.05] hover:text-white',
                        )}
                      >
                        {active && !collapsed ? (
                          <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-lime" aria-hidden="true" />
                        ) : null}
                        <Icon
                          className={cn('h-[17px] w-[17px] shrink-0', active ? 'text-lime' : 'text-nav-muted group-hover:text-white')}
                          aria-hidden="true"
                        />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                        {!collapsed && item.key === 'assistant' ? (
                          <span className="ml-auto rounded-full bg-lime px-1.5 py-px font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#1b2a08]">
                            AI
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-white/[0.07] p-3', collapsed && 'px-3')}>
        {!collapsed ? (
          <div className="relative mb-2 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-accent/30 blur-2xl" aria-hidden="true" />
            <span className="relative flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Employee portal
            </span>
            <p className="relative mt-2 text-[12.5px] font-medium leading-snug text-white">Your workday, in one calm place.</p>
            <p className="relative mt-1.5 font-mono text-[9px] text-nav-muted">Self-service · Permission-aware</p>
          </div>
        ) : null}

        {!collapsed && !mobile ? (
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[11.5px] text-nav-muted transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" /> Collapse sidebar
          </button>
        ) : null}
        {collapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mt-1 flex h-9 w-full items-center justify-center rounded-xl text-nav-muted transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function EmployeeSidebar() {
  const { sidebarCollapsed, mobileNavOpen, setMobileNav } = useAppStore();
  const location = useLocation();

  useEffect(() => {
    setMobileNav(false);
  }, [location.pathname, location.search, setMobileNav]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNav(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileNavOpen, setMobileNav]);

  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-white/[0.05] bg-nav shadow-[16px_0_40px_-30px_rgba(11,17,34,0.5)] transition-[width] duration-300 ease-out lg:block',
          sidebarCollapsed ? 'w-[80px]' : 'w-[264px]',
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_20%_0%,rgba(79,70,229,0.22),transparent_65%)]" aria-hidden="true" />
        <div className="relative h-full">
          <SidebarInner collapsed={sidebarCollapsed} />
        </div>
      </aside>

      <AnimatePresence>
        {mobileNavOpen ? (
          <div className="fixed inset-0 z-[80] lg:hidden">
            <motion.div
              className="absolute inset-0 bg-[#050916]/60 backdrop-blur-[3px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNav(false)}
              aria-hidden="true"
            />
            <motion.div
              className="absolute inset-y-0 left-0 w-[286px] max-w-[86vw] bg-nav shadow-pop"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 34, stiffness: 340 }}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_20%_0%,rgba(79,70,229,0.22),transparent_65%)]" aria-hidden="true" />
              <div className="relative h-full">
                <SidebarInner collapsed={false} mobile onNavigate={() => setMobileNav(false)} />
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
