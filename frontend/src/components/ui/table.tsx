import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn, formatNumber } from '@/lib/utils';
import { IconButton, SearchInput, Skeleton } from './primitives';

/* --------------------------------- DataTable -------------------------------- */

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: T) => ReactNode;
  /** When present, the column can be sorted by this value. */
  sortValue?: (row: T) => string | number;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  searchKeys?: (row: T) => string;
  placeholder?: string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  toolbar?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  initialSort?: { key: string; direction: 'asc' | 'desc' };
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchKeys,
  placeholder = 'Search…',
  pageSize = 8,
  onRowClick,
  toolbar,
  emptyTitle = 'Nothing to show yet',
  emptyDescription = 'Records will appear here as soon as they exist.',
  loading = false,
  initialSort,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(initialSort ?? null);
  const searchable = Boolean(searchKeys);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    let result = rows;
    if (term && searchKeys) {
      const tokens = term.split(/\s+/);
      result = result.filter((row) => {
        const haystack = searchKeys(row).toLowerCase();
        return tokens.every((token) => haystack.includes(token));
      });
    }
    if (sort) {
      const column = columns.find((c) => c.key === sort.key);
      if (column?.sortValue) {
        const getValue = column.sortValue;
        result = [...result].sort((a, b) => {
          const va = getValue(a);
          const vb = getValue(b);
          if (typeof va === 'number' && typeof vb === 'number') return sort.direction === 'asc' ? va - vb : vb - va;
          return sort.direction === 'asc'
            ? String(va).localeCompare(String(vb))
            : String(vb).localeCompare(String(va));
        });
      }
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, query, sort, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  const from = filtered.length === 0 ? 0 : start + 1;
  const to = Math.min(start + pageSize, filtered.length);

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const alignClass = (align: Column<T>['align']) =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <div className="min-w-0">
      {(searchable || toolbar) ? (
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {searchable ? (
            <SearchInput
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={placeholder}
              aria-label={placeholder}
              className="w-full sm:w-72"
            />
          ) : (
            <span />
          )}
          {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-line bg-surface-2/70">
                {columns.map((column) => {
                  const active = sort?.key === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      className={cn(
                        'whitespace-nowrap px-4 py-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted',
                        alignClass(column.align),
                        column.className,
                      )}
                    >
                      {column.sortValue ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          className={cn(
                            'inline-flex items-center gap-1 uppercase transition-colors hover:text-ink',
                            active && 'text-ink',
                          )}
                        >
                          {column.header}
                          {active ? (
                            sort?.direction === 'asc' ? (
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            )
                          ) : null}
                        </button>
                      ) : (
                        column.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-line last:border-0">
                      {columns.map((column) => (
                        <td key={column.key} className="px-4 py-3.5">
                          <Skeleton className="h-4 w-full max-w-[140px]" />
                        </td>
                      ))}
                    </tr>
                  ))
                : visible.map((row) => (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn(
                        'border-b border-line/70 transition-colors last:border-0',
                        onRowClick ? 'cursor-pointer hover:bg-surface-2' : 'hover:bg-surface-2/50',
                      )}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={cn('px-4 py-3 align-middle text-ink-2', alignClass(column.align), column.className)}
                        >
                          {column.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface-2 text-muted">
              <Inbox className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-[13.5px] font-semibold text-ink">
              {query.trim() ? `No matches for “${query.trim()}”` : emptyTitle}
            </p>
            <p className="mt-1 max-w-xs text-[12px] text-muted">
              {query.trim() ? 'Try a shorter search term.' : emptyDescription}
            </p>
          </div>
        ) : null}

        {filtered.length > pageSize ? (
          <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-2/40 px-4 py-2.5">
            <p className="font-mono text-[10px] text-muted">
              {formatNumber(from)}–{formatNumber(to)} of {formatNumber(filtered.length)}
            </p>
            <div className="flex items-center gap-1">
              <IconButton
                label="Previous page"
                variant="secondary"
                className="h-7 w-7 rounded-lg"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </IconButton>
              <span className="px-2 font-mono text-[10px] text-muted">
                {safePage} / {totalPages}
              </span>
              <IconButton
                label="Next page"
                variant="secondary"
                className="h-7 w-7 rounded-lg"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------------------------- StatTile -------------------------------- */

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'lime';
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-surface-2 text-ink-2 ring-line',
    accent: 'bg-accent-soft text-accent ring-accent/15',
    success: 'bg-success-bg text-success ring-success/15',
    warning: 'bg-warning-bg text-warning ring-warning/15',
    danger: 'bg-danger-bg text-danger ring-danger/15',
    info: 'bg-info-bg text-info ring-info/15',
    lime: 'bg-lime/60 text-lime-ink ring-lime/40',
  };
  return (
    <article
      className={cn(
        'surface-card group relative overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong sm:p-5',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        {icon ? (
          <span className={cn('flex h-8 w-8 items-center justify-center rounded-[10px] ring-1 transition-transform group-hover:scale-105', tones[tone])}>
            {icon}
          </span>
        ) : null}
        <span className="text-[12px] font-medium text-muted">{label}</span>
      </div>
      <p className="num mt-3.5 truncate text-[24px] font-semibold leading-none text-ink sm:text-[26px]">{value}</p>
      {hint ? <p className="mt-2.5 truncate text-[11.5px] text-muted">{hint}</p> : null}
    </article>
  );
}

/* --------------------------------- InfoRow ---------------------------------- */

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/70 py-2.5 text-[12.5px] last:border-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

/* -------------------------------- Tabbed page ------------------------------- */

export function ViewTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="tablist" className="no-scrollbar -mx-1 mb-5 flex items-center gap-1 overflow-x-auto border-b border-line px-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-1.5 px-3 pb-3 pt-1 text-[13px] font-medium transition-colors',
              active ? 'text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {option.label}
            {typeof option.count === 'number' ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-px font-mono text-[9.5px]',
                  active ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-muted',
                )}
              >
                {option.count}
              </span>
            ) : null}
            {active ? (
              <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-accent" aria-hidden="true" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
