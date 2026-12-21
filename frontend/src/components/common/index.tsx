import { useId, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn, formatCurrency, formatNumber, formatPercent } from '@/lib/utils';
import type { Kpi } from '@/types';

/* ----------------------------------- Logo ---------------------------------- */

export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[11px] bg-lime text-[#0b1122]', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none">
        <path
          d="M5 19V5l14 14V5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({ collapsed = false, inverse = true }: { collapsed?: boolean; inverse?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed ? (
        <span className="flex items-baseline gap-2">
          <span
            className={cn(
              'text-[21px] font-semibold leading-none tracking-[-0.055em]',
              inverse ? 'text-white' : 'text-ink',
            )}
          >
            Nexora
          </span>
          <span className="rounded-md border border-lime/25 bg-lime/10 px-1.5 py-0.5 font-mono text-[8.5px] font-medium uppercase tracking-[0.12em] text-lime">
            ERP
          </span>
        </span>
      ) : null}
    </span>
  );
}

/* -------------------------------- PageHeader ------------------------------- */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('mb-6 animate-fade-up sm:mb-8', className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          {eyebrow ? <div className="eyebrow mb-2.5 flex items-center gap-2">{eyebrow}</div> : null}
          <h1 className="text-balance text-[28px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[34px]">
            {title}
          </h1>
          {description ? (
            <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-sm">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </header>
  );
}

/* --------------------------------- Sparkline ------------------------------- */

export function Sparkline({
  data,
  color = 'var(--accent)',
  width = 112,
  height = 40,
  fill = true,
  className,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, '');
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pad = 3;
  const points = data.map((value, index) => {
    const x = pad + (index / (data.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (value - min) / range) * (height - pad * 2);
    return [x, y] as const;
  });
  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1][0].toFixed(1)},${height} L${points[0][0].toFixed(1)},${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn('overflow-visible', className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill ? <path d={area} fill={`url(#${gradientId})`} /> : null}
      <path d={line} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="2.6" fill={color} stroke="var(--surface)" strokeWidth="1.5" />
    </svg>
  );
}

/* -------------------------------- TrendPill -------------------------------- */

export function TrendPill({
  change,
  trend,
  positiveIsGood = true,
  inverse = false,
  className,
}: {
  change: number;
  trend: 'up' | 'down';
  positiveIsGood?: boolean;
  inverse?: boolean;
  className?: string;
}) {
  const good = trend === 'up' ? positiveIsGood : !positiveIsGood;
  const Icon = trend === 'up' ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-medium leading-4',
        inverse
          ? good
            ? 'bg-lime/15 text-lime'
            : 'bg-red-400/15 text-red-300'
          : good
            ? 'bg-success-bg text-success'
            : 'bg-danger-bg text-danger',
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {Math.abs(change).toFixed(1)}%
    </span>
  );
}

/* -------------------------------- MetricCard ------------------------------- */

function formatMetric(kpi: Pick<Kpi, 'value' | 'format'>) {
  if (kpi.format === 'currency') return formatCurrency(kpi.value);
  if (kpi.format === 'percent') return `${kpi.value.toFixed(1)}%`;
  return formatNumber(kpi.value);
}

export function MetricCard({
  kpi,
  icon,
  index = 0,
  positiveIsGood = true,
  className,
}: {
  kpi: Kpi;
  icon: ReactNode;
  index?: number;
  positiveIsGood?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'surface-card group relative overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong sm:p-5',
        className,
      )}
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-surface-2 text-ink-2 ring-1 ring-line transition-colors group-hover:bg-accent-soft group-hover:text-accent group-hover:ring-accent/15">
            {icon}
          </span>
          <span className="text-[12.5px] font-medium text-muted">{kpi.label}</span>
        </div>
        <TrendPill change={kpi.change} trend={kpi.trend} positiveIsGood={positiveIsGood} />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="num truncate text-[26px] font-semibold leading-none text-ink sm:text-[29px]">
            {formatMetric(kpi)}
          </p>
          <p className="mt-2.5 truncate text-[11.5px] text-muted">{kpi.note}</p>
        </div>
        <Sparkline
          data={kpi.spark}
          width={86}
          height={36}
          color={kpi.trend === 'up' || !positiveIsGood ? 'var(--accent)' : 'var(--warning)'}
          className="hidden shrink-0 sm:block"
        />
      </div>
    </article>
  );
}

/* -------------------------------- ChartCard -------------------------------- */

export function ChartCard({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('surface-card flex min-w-0 flex-col overflow-hidden', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          {eyebrow ? <p className="eyebrow mb-1.5">{eyebrow}</p> : null}
          <h2 className="text-[15.5px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
          {description ? <p className="mt-1 text-[12px] text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className={cn('min-w-0 flex-1 px-3 pb-4 pt-3 sm:px-5 sm:pb-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/* ---------------------------------- Kbd ------------------------------------ */

export function Kbd({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border px-1.5 font-mono text-[10px] font-medium',
        light ? 'border-white/15 bg-white/10 text-white/70' : 'border-line bg-surface-2 text-muted',
      )}
    >
      {children}
    </kbd>
  );
}

export function ChangeLabel({ value, suffix = 'vs. previous period' }: { value: number; suffix?: string }) {
  return (
    <span className="text-[11.5px] text-muted">
      <span className={value >= 0 ? 'font-medium text-success' : 'font-medium text-danger'}>{formatPercent(value)}</span> {suffix}
    </span>
  );
}
