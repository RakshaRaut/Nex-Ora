import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAppStore, useCurrentOrg } from '@/stores/useAppStore';
import { DEMO_ORGS } from '@/data/demo';
import { FOOTER_NAV, NAV_SECTIONS, isChildActive, isNavItemActive, type NavItem } from '@/constants/navigation';
import { Logo } from '@/components/common';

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
  const navigate = useNavigate();
  const { orgId, setOrgId, toggleSidebar, setMobileNav } = useAppStore();
  const org = useCurrentOrg();
  const view = new URLSearchParams(location.search).get('view');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [orgOpen, setOrgOpen] = useState(false);

  const activeParents = useMemo(() => {
    const parents = new Set<string>();
    for (const section of NAV_SECTIONS) {
      for (const item of section.items) {
        if (item.children && (location.pathname === item.to || item.children.some((child) => isChildActive(child, location.pathname, view)))) {
          parents.add(item.label);
        }
      }
    }
    return parents;
  }, [location.pathname, view]);

  const activeKey = [...activeParents].sort().join('|');
  const [lastActiveKey, setLastActiveKey] = useState(activeKey);
  if (lastActiveKey !== activeKey) {
    setLastActiveKey(activeKey);
    setExpanded((prev) => {
      const next = new Set(prev);
      activeParents.forEach((label) => next.add(label));
      return next;
    });
  }

  const toggleGroup = (label: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const handleNavigate = () => {
    setOrgOpen(false);
    onNavigate?.();
  };

  const selectOrg = (id: string) => {
    if (id === orgId) {
      setOrgOpen(false);
      return;
    }
    setOrgId(id);
    setOrgOpen(false);
    const next = DEMO_ORGS.find((item) => item.id === id);
    toast.success(`Switched to ${next?.name}`, { description: 'Demo workspace · sample data stays the same across organizations.' });
    navigate('/');
    onNavigate?.();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand */}
      <div className={cn('flex h-16 shrink-0 items-center justify-between px-5', collapsed && 'justify-center px-3')}>
        <Link to="/" onClick={handleNavigate} aria-label="Nexora home" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-lime">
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

      {/* Organization switcher */}
      <div className={cn('relative z-20 shrink-0', collapsed ? 'px-3 pb-2' : 'px-3 pb-3')}>
        <button
          type="button"
          onClick={() => setOrgOpen((open) => !open)}
          aria-expanded={orgOpen}
          aria-haspopup="listbox"
          title={collapsed ? org.name : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.04] text-left transition-colors hover:border-white/15 hover:bg-white/[0.07]',
            collapsed ? 'justify-center p-2' : 'px-2.5 py-2.5',
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#4f46e5] to-[#312e81] font-mono text-[10.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            {org.name
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')}
          </span>
          {!collapsed ? (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium leading-tight text-white">{org.name}</span>
                <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.09em] text-nav-muted">
                  {org.plan} plan · Demo
                </span>
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-nav-muted" aria-hidden="true" />
            </>
          ) : null}
        </button>

        {orgOpen ? (
          <>
            {!collapsed ? <div className="fixed inset-0 z-10" onClick={() => setOrgOpen(false)} aria-hidden="true" /> : null}
            <div
              role="listbox"
              aria-label="Switch organization"
              className={cn(
                'absolute z-30 w-64 animate-scale-in overflow-hidden rounded-2xl border border-white/10 bg-nav-2 p-1.5 shadow-pop',
                collapsed ? 'left-[76px] top-0' : 'left-3 right-3 top-[calc(100%+4px)] w-auto',
              )}
            >
              <p className="px-2.5 pb-1.5 pt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-nav-muted">
                Your organizations
              </p>
              {DEMO_ORGS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={item.id === orgId}
                  onClick={() => selectOrg(item.id)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.08] font-mono text-[9.5px] font-semibold text-white">
                    {item.name
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-white">{item.name}</span>
                    <span className="block truncate text-[10.5px] text-nav-muted">{item.industry}</span>
                  </span>
                  {item.id === orgId ? <Check className="h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" /> : null}
                </button>
              ))}
              <div className="mt-1 border-t border-white/10 px-2.5 pb-1 pt-2 font-mono text-[9px] leading-relaxed text-nav-muted/70">
                Multi-company switching is a demo preview.
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Navigation */}
      <nav aria-label="Primary" className={cn('no-scrollbar min-h-0 flex-1 overflow-y-auto pb-4', collapsed ? 'px-3' : 'px-3')}>
        {NAV_SECTIONS.map((section, sectionIndex) => (
          <div key={section.label} className={cn(sectionIndex > 0 && 'mt-5')}>
            {!collapsed ? (
              <p className="mb-1.5 px-3 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-nav-muted/65">
                {section.label}
              </p>
            ) : sectionIndex > 0 ? (
              <div className="mx-auto mb-3 h-px w-8 bg-white/[0.08]" aria-hidden="true" />
            ) : null}
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <SidebarNavItem
                  key={item.label}
                  item={item}
                  collapsed={collapsed}
                  active={isNavItemActive(item, location.pathname, view)}
                  expanded={expanded.has(item.label)}
                  pathname={location.pathname}
                  view={view}
                  onToggle={() => toggleGroup(item.label)}
                  onNavigate={handleNavigate}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-white/[0.07] p-3', collapsed && 'px-3')}>
        {!collapsed ? (
          <div className="relative mb-2 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-accent/30 blur-2xl" aria-hidden="true" />
            <div className="relative flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
                <Sparkles className="h-3 w-3" aria-hidden="true" /> Copilot impact
              </span>
              <span className="font-mono text-[9.5px] text-nav-muted">Dec</span>
            </div>
            <p className="relative mt-2 text-[12.5px] font-medium leading-snug text-white">
              31.4 hours given back to your team
            </p>
            <div className="relative mt-3 h-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[68%] rounded-full bg-lime" />
            </div>
            <p className="relative mt-1.5 font-mono text-[9px] text-nav-muted">68% of monthly automation goal</p>
          </div>
        ) : null}

        <ul className="space-y-0.5">
          {FOOTER_NAV.map((item) => (
            <SidebarNavItem
              key={item.label}
              item={item}
              collapsed={collapsed}
              active={isNavItemActive(item, location.pathname, view)}
              expanded={false}
              pathname={location.pathname}
              view={view}
              onToggle={() => undefined}
              onNavigate={handleNavigate}
            />
          ))}
        </ul>

        {!collapsed && !mobile ? (
          <button
            type="button"
            onClick={toggleSidebar}
            className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[11.5px] text-nav-muted transition-colors hover:bg-white/[0.05] hover:text-white"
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

function SidebarNavItem({
  item,
  collapsed,
  active,
  expanded,
  pathname,
  view,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  expanded: boolean;
  pathname: string;
  view: string | null;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const hasChildren = Boolean(item.children?.length);
  const showChildren = !collapsed && hasChildren && expanded;

  if (hasChildren && !collapsed) {
    return (
      <li>
        <div
          className={cn(
            'group relative flex items-center rounded-[11px] transition-colors',
            active ? 'bg-white/[0.085] text-white' : 'text-nav-muted hover:bg-white/[0.05] hover:text-white',
          )}
        >
          {active ? <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-lime" aria-hidden="true" /> : null}
          <Link
            to={item.to}
            onClick={onNavigate}
            className="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 pl-3.5 pr-1 text-[13px] font-medium"
          >
            <Icon className={cn('h-[17px] w-[17px] shrink-0', active ? 'text-lime' : 'text-nav-muted group-hover:text-white')} aria-hidden="true" />
            <span className="truncate">{item.label}</span>
            {item.badge ? (
              <span className="rounded-full bg-lime px-1.5 py-px font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#1b2a08]">
                {item.badge}
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={onToggle}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${item.label}`}
            aria-expanded={expanded}
            className="mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-nav-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', expanded && 'rotate-180')} aria-hidden="true" />
          </button>
        </div>
        {showChildren ? (
          <ul className="ml-[26px] mt-0.5 space-y-0.5 border-l border-white/[0.08] pl-3">
            {item.children?.map((child) => {
              const childActive = isChildActive(child, pathname, view);
              return (
                <li key={child.to}>
                  <Link
                    to={child.to}
                    onClick={onNavigate}
                    aria-current={childActive ? 'page' : undefined}
                    className={cn(
                      'relative block rounded-lg px-3 py-[7px] text-[12.5px] transition-colors',
                      childActive ? 'bg-white/[0.06] font-medium text-white' : 'text-nav-muted/85 hover:bg-white/[0.04] hover:text-white',
                    )}
                  >
                    {childActive ? (
                      <span className="absolute -left-[13px] top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime ring-4 ring-nav" aria-hidden="true" />
                    ) : null}
                    {child.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <li>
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
        {active && !collapsed ? <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-lime" aria-hidden="true" /> : null}
        <Icon className={cn('h-[17px] w-[17px] shrink-0', active ? 'text-lime' : 'text-nav-muted group-hover:text-white')} aria-hidden="true" />
        {!collapsed ? (
          <>
            <span className="truncate">{item.label}</span>
            {item.badge ? (
              <span className="ml-auto rounded-full bg-lime px-1.5 py-px font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#1b2a08]">
                {item.badge}
              </span>
            ) : null}
          </>
        ) : null}
      </Link>
    </li>
  );
}

export function Sidebar() {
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

