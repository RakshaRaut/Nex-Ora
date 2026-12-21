import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  Clock3,
  CornerDownLeft,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { PRODUCTS, RECENT_SEARCHES, buildSearchIndex } from '@/data/demo';
import { SEARCH_SCOPES } from '@/constants/navigation';
import type { SearchResult } from '@/types';
import { Kbd } from '@/components/common';

const SHORTCUTS: SearchResult[] = [
  { id: 'shortcut-dashboard', group: 'Assets', title: 'Dashboard', subtitle: 'Executive overview and AI morning brief', href: '/' },
  { id: 'shortcut-ai', group: 'Assets', title: 'Nexora AI', subtitle: 'Ask questions and approve business actions', href: '/ai' },
  { id: 'shortcut-hr', group: 'Employees', title: 'Human Resources', subtitle: 'People directory, attendance, leave and payroll', href: '/hr?view=employees' },
  { id: 'shortcut-crm', group: 'Customers', title: 'CRM pipeline', subtitle: 'Leads, opportunities and contacts', href: '/crm' },
  { id: 'shortcut-inventory', group: 'Products', title: 'Inventory', subtitle: 'Products, stock levels and reorder alerts', href: '/inventory' },
  { id: 'shortcut-procurement', group: 'Suppliers', title: 'Procurement', subtitle: 'Suppliers, requisitions and purchase orders', href: '/procurement' },
  { id: 'shortcut-sales', group: 'Orders', title: 'Sales orders', subtitle: 'Quotations, orders, invoices and customers', href: '/sales?view=orders' },
  { id: 'shortcut-finance', group: 'Invoices', title: 'Finance', subtitle: 'Cash position, invoices, expenses and ledger', href: '/finance' },
  { id: 'shortcut-manufacturing', group: 'Assets', title: 'Manufacturing', subtitle: 'Bills of materials, production orders and quality', href: '/manufacturing' },
  { id: 'shortcut-reports', group: 'Assets', title: 'Reports & Analytics', subtitle: 'Report packs and export tools', href: '/reports' },
  { id: 'shortcut-settings', group: 'Assets', title: 'Settings', subtitle: 'Profile, organization, team and permissions', href: '/settings' },
];

function groupIcon(group: SearchResult['group']) {
  return SEARCH_SCOPES.find((scope) => scope.group === group)?.icon ?? Boxes;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const location = useLocation();
  const { commandOpen, setCommandOpen } = useAppStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState<string[]>(RECENT_SEARCHES);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const index = useMemo(() => buildSearchIndex(), []);

  // Reset the palette state when it opens or when the route changes.
  const [wasOpen, setWasOpen] = useState(commandOpen);
  if (wasOpen !== commandOpen) {
    setWasOpen(commandOpen);
    if (commandOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }
  const locationKey = location.pathname + location.search;
  const [lastLocationKey, setLastLocationKey] = useState(locationKey);
  if (lastLocationKey !== locationKey) {
    setLastLocationKey(locationKey);
    if (commandOpen) setCommandOpen(false);
  }

  // Global keyboard shortcut: Ctrl/Cmd + K.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(!useAppStore.getState().commandOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previous;
    };
  }, [commandOpen]);

  const trimmed = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!trimmed) return [];
    const tokens = trimmed.split(/\s+/);
    let results = index.filter((item) => {
      const haystack = `${item.title} ${item.subtitle} ${item.group} ${item.id}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
    if (/(low stock|reorder|below)/.test(trimmed)) {
      const low = PRODUCTS.filter((p) => p.status === 'Active' && p.stock < p.reorder).map<SearchResult>((p) => ({
        id: `${p.id}-low`,
        group: 'Products',
        title: p.name,
        subtitle: `${p.sku} · ${p.stock} on hand · reorder at ${p.reorder}`,
        href: '/inventory?filter=low-stock',
      }));
      results = [...low, ...results];
    }
    return results.slice(0, 24);
  }, [trimmed, index]);

  const groups = useMemo(() => {
    const order: SearchResult['group'][] = ['Employees', 'Products', 'Customers', 'Suppliers', 'Orders', 'Invoices', 'Assets'];
    return order
      .map((group) => ({ group, items: filtered.filter((item) => item.group === group) }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => {
    if (!commandOpen) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-result-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, commandOpen]);

  const close = () => setCommandOpen(false);

  const choose = (item: SearchResult, remember = query) => {
    const term = remember.trim();
    if (term) setRecent((prev) => [term, ...prev.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 5));
    setCommandOpen(false);
    navigate(item.href);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flat.length) setActiveIndex((i) => (i + 1) % flat.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flat.length) setActiveIndex((i) => (i - 1 + flat.length) % flat.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = flat[activeIndex];
      if (item) choose(item);
    }
  };

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {commandOpen ? (
        <div className="fixed inset-0 z-[100] flex items-start justify-center p-3 pt-[8vh] sm:p-6 sm:pt-[12vh]" role="dialog" aria-modal="true" aria-label="Global search">
          <motion.div
            className="absolute inset-0 bg-[#050916]/55 backdrop-blur-[4px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[78vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-pop"
          >
            {/* Search input */}
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3.5 sm:px-5">
              <Search className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Search employees, products, orders, invoices…"
                aria-label="Search across Nexora"
                role="combobox"
                aria-expanded="true"
                aria-controls="search-results"
                aria-activedescendant={flat[activeIndex] ? `search-result-${flat[activeIndex].id}` : undefined}
                className="h-7 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-faint"
              />
              {query ? (
                <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="Clear search" className="rounded-lg p-1.5 text-faint hover:bg-surface-3 hover:text-ink">
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={close}
                className="hidden h-6 items-center rounded-md border border-line bg-surface-2 px-2 font-mono text-[10px] text-muted transition-colors hover:text-ink sm:inline-flex"
              >
                ESC
              </button>
            </div>

            {/* Results */}
            <div ref={listRef} id="search-results" className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
              {!trimmed ? (
                <>
                  <div className="px-2 pb-2 pt-1">
                    <p className="eyebrow mb-2.5 flex items-center gap-1.5">
                      <Clock3 className="h-3 w-3" aria-hidden="true" /> Recent searches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recent.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => { setQuery(term); setActiveIndex(0); inputRef.current?.focus(); }}
                          className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[12px] text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mx-2 my-2 h-px bg-line" />
                  <p className="eyebrow px-2 pb-2 pt-1">Jump to</p>
                  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                    {SHORTCUTS.map((item) => {
                      const Icon = groupIcon(item.group);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => choose(item, '')}
                          className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-surface-2 text-muted ring-1 ring-line transition-colors group-hover:bg-accent-soft group-hover:text-accent group-hover:ring-accent/15">
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-medium text-ink">{item.title}</span>
                            <span className="block truncate text-[11px] text-muted">{item.subtitle}</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                  <div className="mx-2 mt-3 flex items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <p className="text-[11.5px] text-muted">
                      Looking for an answer instead of a record?{' '}
                      <button type="button" onClick={() => { setCommandOpen(false); navigate('/ai'); }} className="font-medium text-accent hover:underline">
                        Ask Nexora AI
                      </button>
                    </p>
                  </div>
                </>
              ) : flat.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-muted">
                    <Search className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-[14px] font-semibold text-ink">No results for “{query.trim()}”</p>
                  <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-muted">
                    Try a name, SKU, order number or company. Or ask Nexora AI to find the answer for you.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setCommandOpen(false); navigate('/ai'); }}
                    className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Ask Nexora AI instead
                  </button>
                </div>
              ) : (
                groups.map((group) => {
                  const ScopeIcon = groupIcon(group.group);
                  return (
                    <div key={group.group} className="mb-3 last:mb-0">
                      <p className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-muted">
                        <ScopeIcon className="h-3 w-3" aria-hidden="true" /> {group.group}
                        <span className="ml-1 text-faint">{group.items.length}</span>
                      </p>
                      {group.items.map((item) => {
                        runningIndex += 1;
                        const idx = runningIndex;
                        const active = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            id={`search-result-${item.id}`}
                            data-result-index={idx}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => choose(item)}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors',
                              active ? 'bg-accent-soft' : 'hover:bg-surface-2',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[10.5px] font-semibold',
                                active ? 'bg-accent text-white dark:text-[#0b1020]' : 'bg-surface-3 text-ink-2',
                              )}
                            >
                              {item.title.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={cn('block truncate text-[13px] font-medium', active ? 'text-ink' : 'text-ink-2')}>{item.title}</span>
                              <span className="block truncate text-[11.5px] text-muted">{item.subtitle}</span>
                            </span>
                            <span className={cn('hidden shrink-0 font-mono text-[9px] uppercase tracking-wider sm:block', active ? 'text-accent' : 'text-faint')}>
                              {item.id}
                            </span>
                            {active ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-surface-2/60 px-4 py-2.5 sm:px-5">
              <div className="flex items-center gap-3 text-[11px] text-muted">
                <span className="flex items-center gap-1">
                  <Kbd>↑</Kbd>
                  <Kbd>↓</Kbd>
                  <span className="hidden sm:inline">to navigate</span>
                </span>
                <span className="flex items-center gap-1">
                  <Kbd>↵</Kbd>
                  <span className="hidden sm:inline">to open</span>
                </span>
              </div>
              <span className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                {trimmed ? `${flat.length} results · demo index` : 'Nexora search'}
              </span>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
