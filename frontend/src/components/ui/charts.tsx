import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn, formatCurrency } from '@/lib/utils';

const CHART_COLORS = ['#4f46e5', '#7c83f5', '#c9f26b', '#f2b866', '#67c7b1', '#f28b6b', '#94a3b8'];

const axisStyle = {
  fontSize: 10,
  fontFamily: 'Geist Mono Variable, monospace',
  fill: 'var(--muted)',
} as const;

function ChartTip({
  active,
  payload,
  label,
  currency = true,
  suffix,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number | string; color?: string; dataKey?: string }[];
  label?: string | number;
  currency?: boolean;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-nav px-3 py-2 text-white shadow-pop">
      {label != null ? <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.1em] text-nav-muted">{label}</p> : null}
      <div className="space-y-0.5">
        {payload.map((entry, index) => {
          const value = Number(entry.value ?? 0);
          return (
            <p key={`${entry.name}-${index}`} className="flex items-center justify-between gap-4 text-[11.5px]">
              <span className="flex items-center gap-1.5 text-white/75">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="num font-medium">
                {currency ? formatCurrency(value) : `${value.toLocaleString('en-US')}${suffix ?? ''}`}
              </span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------- TrendAreaChart ------------------------------ */

export interface TrendSeries {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

export function TrendAreaChart({
  data,
  xKey,
  series,
  height = 280,
  currency = true,
  suffix,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: TrendSeries[];
  height?: number;
  currency?: boolean;
  suffix?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
          <defs>
            {series.map((item) => (
              <linearGradient key={item.key} id={`grad-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={item.color} stopOpacity={0.26} />
                <stop offset="100%" stopColor={item.color} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey={xKey} tick={axisStyle} tickLine={false} axisLine={false} dy={8} />
          <YAxis
            tick={axisStyle}
            tickLine={false}
            axisLine={false}
            width={62}
            tickFormatter={(value: number) => (currency ? `$${Math.round(value / 1000)}k` : String(value))}
          />
          <Tooltip
            content={<ChartTip currency={currency} suffix={suffix} />}
            cursor={{ stroke: 'var(--line-strong)', strokeDasharray: '4 4' }}
          />
          {series.map((item) => (
            <Area
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stroke={item.color}
              strokeWidth={2.2}
              strokeDasharray={item.dashed ? '5 5' : undefined}
              fill={item.dashed ? 'transparent' : `url(#grad-${item.key})`}
              dot={false}
              activeDot={{ r: 3.5, strokeWidth: 2, stroke: 'var(--surface)' }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------- GroupedBarChart ----------------------------- */

export function SimpleBarChart({
  data,
  xKey,
  series,
  height = 240,
  currency = true,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: { key: string; label: string; color: string }[];
  height?: number;
  currency?: boolean;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 0 }} barGap={4}>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey={xKey} tick={axisStyle} tickLine={false} axisLine={false} dy={8} />
          <YAxis
            tick={axisStyle}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value: number) => (currency ? `$${Math.round(value / 1000)}k` : String(value))}
          />
          <Tooltip content={<ChartTip currency={currency} />} cursor={{ fill: 'var(--surface-2)' }} />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.label} fill={item.color} radius={[5, 5, 0, 0]} maxBarSize={22} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ----------------------------------- Donut ---------------------------------- */

export function DonutChart({
  data,
  height = 230,
  centerValue,
  centerLabel,
  currency = true,
}: {
  data: { name: string; value: number; color?: string }[];
  height?: number;
  centerValue?: string;
  centerLabel?: string;
  currency?: boolean;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: height, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="66%"
              outerRadius="94%"
              paddingAngle={2.5}
              stroke="none"
            >
              {data.map((item, index) => (
                <Cell key={item.name} fill={item.color ?? CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTip currency={currency} />} />
          </PieChart>
        </ResponsiveContainer>
        {centerValue ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="num text-[19px] font-semibold leading-none text-ink">{centerValue}</span>
            {centerLabel ? <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {data.map((item, index) => (
          <li key={item.name} className="flex items-center justify-between gap-3 text-[12px]">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.color ?? CHART_COLORS[index % CHART_COLORS.length] }}
              />
              <span className="truncate text-ink-2">{item.name}</span>
            </span>
            <span className="num shrink-0 font-medium text-ink">
              {total > 0 ? `${Math.round((item.value / total) * 100)}%` : '0%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------- HBarList --------------------------------- */

export function HBarList({
  items,
  className,
}: {
  items: { label: string; value: number; display?: string; color?: string; hint?: string }[];
  className?: string;
}) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ul className={cn('space-y-3.5', className)}>
      {items.map((item, index) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px]">
            <span className="min-w-0 truncate font-medium text-ink-2">{item.label}</span>
            <span className="num shrink-0 text-ink">
              {item.display ?? item.value.toLocaleString('en-US')}
              {item.hint ? <span className="ml-1.5 font-sans text-[10.5px] font-normal text-muted">{item.hint}</span> : null}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full transition-[width] duration-700"
              style={{
                width: `${Math.max(3, (item.value / max) * 100)}%`,
                backgroundColor: item.color ?? CHART_COLORS[index % CHART_COLORS.length],
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------- Panel / Stack ------------------------------ */

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('surface-card flex min-w-0 flex-col overflow-hidden', className)}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-2 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
            {description ? <p className="mt-1 text-[12px] text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn('min-w-0 flex-1 px-5 pb-5 pt-3 sm:px-6', bodyClassName)}>{children}</div>
    </section>
  );
}
