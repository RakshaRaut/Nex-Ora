import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  BriefcaseBusiness,
  CalendarDays,
  Cake,
  CheckCircle2,
  ClipboardList,
  Download,
  Landmark,
  Package,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  UsersRound,
  Wallet,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatNumber } from '@/lib/utils';
import { askCopilot, openCopilot } from '@/lib/copilot';
import { useCurrentOrg } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  ACTIVITIES,
  APPROVALS,
  BIRTHDAYS,
  KPIS,
  ORDER_STATUS,
  PRODUCTS,
  REVENUE_SERIES,
  SALES_BY_CATEGORY,
} from '@/data/demo';
import { MAINTENANCE_SCHEDULE } from '@/data/modules';
import { PageHeader, MetricCard, ChartCard, TrendPill } from '@/components/common';
import { Badge, Button, Progress, Segmented, StatusBadge } from '@/components/ui/primitives';
import { DonutChart, HBarList, TrendAreaChart } from '@/components/ui/charts';
import { StatTile } from '@/components/ui/table';
import type { ActivityItem } from '@/types';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const KPI_ICONS: Record<string, typeof Wallet> = {
  revenue: Wallet,
  profit: TrendingUp,
  orders: ShoppingBag,
  expenses: ReceiptText,
};

const ACTIVITY_ICON: Record<ActivityItem['type'], typeof ShoppingBag> = {
  sales: ShoppingBag,
  inventory: Boxes,
  people: UsersRound,
  finance: Landmark,
  ai: Sparkles,
};

const ACTIVITY_TONE: Record<ActivityItem['type'], string> = {
  sales: 'bg-accent-soft text-accent',
  inventory: 'bg-warning-bg text-warning',
  people: 'bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#7e22ce]/20 dark:text-[#d8b4fe]',
  finance: 'bg-success-bg text-success',
  ai: 'bg-nav text-lime',
};

export function DashboardPage() {
  const org = useCurrentOrg();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [range, setRange] = useState<'12M' | '6M' | '3M'>('12M');
  const [approvals, setApprovals] = useState(APPROVALS);

  const primary = KPIS.slice(0, 4);
  const secondary = KPIS.slice(4);

  const lowStock = useMemo(
    () => PRODUCTS.filter((p) => p.status === 'Active' && p.stock < p.reorder).sort((a, b) => a.stock / a.reorder - b.stock / b.reorder),
    [],
  );

  const series = useMemo(() => {
    const count = range === '12M' ? 12 : range === '6M' ? 6 : 3;
    return REVENUE_SERIES.slice(-count);
  }, [range]);

  const exportSummary = () => {
    downloadCsv(
      'nexora-dashboard-summary',
      ['Metric', 'Value', 'Change %', 'Note'],
      [
        ...KPIS.map((k) => [k.label, k.value, k.change, k.note] as [string, number, number, string]),
        ...REVENUE_SERIES.map((row) => [`Revenue ${row.month}`, row.revenue, '', '']),
      ],
    );
    toast.success('Dashboard summary exported', { description: 'CSV downloaded to your device.' });
  };

  const resolveApproval = (id: string) => {
    setApprovals((prev) => prev.filter((a) => a.id !== id));
    toast.success('Approval routed', { description: 'The request moved forward and the requester was notified.' });
  };

  const groupedOrderStatus = ORDER_STATUS.map((item) => ({ name: item.name, value: item.value, color: item.color }));

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Wednesday, 17 December · {org.name}
          </>
        }
        title={`${greeting()}, ${user.name.split(' ')[0]}.`}
        description="Here is what changed across Northstar Industries since yesterday, and what needs your attention next."
        actions={
          <>
            <Button variant="secondary" onClick={exportSummary}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="primary" onClick={() => askCopilot('Generate a business report')}>
              <Sparkles className="h-4 w-4 text-lime" aria-hidden="true" /> Ask Copilot
            </Button>
          </>
        }
      />

      {/* AI morning brief */}
      <section className="relative mb-6 overflow-hidden rounded-[26px] bg-nav text-white shadow-pop">
        <div className="ink-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-28 h-[360px] w-[360px] rounded-full bg-accent/35 blur-[100px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-[280px] w-[280px] rounded-full bg-lime/10 blur-[90px]" aria-hidden="true" />
        <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Copilot morning brief
              <span className="ml-1 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[9px] tracking-[0.1em] text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" /> Live
              </span>
            </p>
            <h2 className="mt-3 text-balance text-[25px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[30px]">
              Three moves protect December revenue.
            </h2>
            <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-nav-muted">
              Revenue is up 5.5% month over month. The risk sits in five understocked SKUs and one purchase order waiting on approval.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button variant="lime" onClick={() => askCopilot('Generate a business report')}>
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Review with Copilot
              </Button>
              <Button variant="outline-light" onClick={openCopilot}>
                Ask a question <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <ul className="space-y-2.5">
            {[
              { icon: AlertTriangle, tone: 'text-[#f2b866]', title: 'Approve PO-30842 today', body: 'Vulcan Castings holds the 27 Dec slot for MO-2218. Delay costs an estimated 3 production days.', to: '/procurement' },
              { icon: Package, tone: 'text-lime', title: 'Replenish 5 low-stock SKUs', body: 'Dosing Pump DG-600 and Flow Sensor FL-300 run out before their incoming stock arrives.', to: '/inventory?filter=low-stock' },
              { icon: ReceiptText, tone: 'text-[#a5b4fc]', title: 'Collect $9,800 from Kestrel Pharma', body: 'INV-20844 is 12 days overdue. The account is otherwise in good standing.', to: '/finance?view=invoices' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title}>
                  <Link
                    to={item.to}
                    className="group flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-3.5 transition-all hover:border-white/20 hover:bg-white/[0.075]"
                  >
                    <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.07]', item.tone)}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold text-white">{item.title}</span>
                      <span className="mt-0.5 block text-[11.5px] leading-relaxed text-nav-muted">{item.body}</span>
                    </span>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-nav-muted transition-transform group-hover:translate-x-0.5 group-hover:text-lime" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Primary KPIs */}
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {primary.map((kpi, index) => {
          const Icon = KPI_ICONS[kpi.id] ?? Wallet;
          return (
            <div key={kpi.id} className="animate-fade-up" style={{ animationDelay: `${index * 60}ms` }}>
              <MetricCard kpi={kpi} index={index} icon={<Icon className="h-4 w-4" aria-hidden="true" />} />
            </div>
          );
        })}
      </section>

      <section aria-label="More metrics" className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {secondary.map((kpi) => (
          <StatTile
            key={kpi.id}
            label={kpi.label}
            value={kpi.format === 'currency' ? formatCurrency(kpi.value) : formatNumber(kpi.value)}
            hint={
              <span className="flex items-center gap-1.5">
                <TrendPill change={kpi.change} trend={kpi.trend} positiveIsGood={kpi.id !== 'inventory'} />
                {kpi.note}
              </span>
            }
            icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
          />
        ))}
      </section>

      {/* Charts */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          eyebrow="Performance"
          title="Revenue, expenses & profit"
          description="Monthly totals across the current fiscal year."
          className="lg:col-span-2"
          actions={
            <Segmented
              size="sm"
              value={range}
              onChange={setRange}
              options={[
                { value: '12M', label: '12M' },
                { value: '6M', label: '6M' },
                { value: '3M', label: '3M' },
              ]}
            />
          }
        >
          <TrendAreaChart
            data={series}
            xKey="month"
            height={292}
            series={[
              { key: 'revenue', label: 'Revenue', color: '#4f46e5' },
              { key: 'expenses', label: 'Expenses', color: '#94a3b8' },
              { key: 'profit', label: 'Profit', color: '#67c7b1' },
            ]}
          />
        </ChartCard>

        <ChartCard eyebrow="Fulfilment" title="Order status" description="All orders this year by stage.">
          <DonutChart data={groupedOrderStatus} height={210} centerValue="1,284" centerLabel="orders" currency={false} />
        </ChartCard>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard eyebrow="Mix" title="Revenue by category" description="December share of product revenue.">
          <HBarList
            className="pt-1"
            items={SALES_BY_CATEGORY.map((item) => ({
              label: item.name,
              value: item.value,
              display: formatCurrency(item.value, { compact: true }),
            }))}
          />
        </ChartCard>

        <ChartCard
          eyebrow="Inventory"
          title="Low-stock watchlist"
          description="Active SKUs below their reorder level."
          actions={
            <Link to="/inventory?filter=low-stock" className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
              Open <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          }
        >
          <ul className="space-y-2">
            {lowStock.map((product) => (
              <li key={product.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: product.accent }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium text-ink">{product.name}</span>
                  <span className="block font-mono text-[10px] text-muted">
                    {product.sku} · {product.stock} / {product.reorder} {product.unit}
                  </span>
                </span>
                <Badge tone="warning">{product.reorder - product.stock} short</Badge>
              </li>
            ))}
          </ul>
        </ChartCard>

        <ChartCard eyebrow="Approvals" title="Waiting on you" description="Requests that block other teams.">
          {approvals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="mb-2 h-6 w-6 text-success" aria-hidden="true" />
              <p className="text-[13px] font-semibold text-ink">All caught up</p>
              <p className="mt-1 text-[12px] text-muted">No approvals are waiting.</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {approvals.map((item) => {
                const href = item.type === 'purchase' ? '/procurement' : item.type === 'leave' ? '/hr?view=leave' : '/finance?view=expenses';
                return (
                  <li key={item.id} className="rounded-xl border border-line bg-surface-2/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-medium leading-snug text-ink">{item.title}</p>
                      {item.amount ? <span className="num shrink-0 text-[12px] font-semibold text-ink">{item.amount}</span> : null}
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                      {item.requester} · {item.meta}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <Button size="sm" variant="primary" onClick={() => resolveApproval(item.id)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => navigate(href)}>
                        Review
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ChartCard>
      </div>

      {/* Activity + pulse */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          eyebrow="Timeline"
          title="Recent activity"
          description="Committed changes across the workspace."
          className="lg:col-span-2"
          actions={
            <Link to="/reports" className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
              Full audit <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          }
        >
          <ol className="relative space-y-1">
            {ACTIVITIES.map((item, index) => {
              const Icon = ACTIVITY_ICON[item.type];
              return (
                <li key={item.id} className="relative flex items-start gap-3.5 py-2.5">
                  {index < ACTIVITIES.length - 1 ? (
                    <span className="absolute left-[15px] top-10 h-[calc(100%-16px)] w-px bg-line" aria-hidden="true" />
                  ) : null}
                  <span className={cn('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]', ACTIVITY_TONE[item.type])}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-[12.5px] leading-snug text-ink-2">
                      <span className="font-semibold text-ink">{item.actor}</span> {item.action}{' '}
                      <span className="font-medium text-ink">{item.target}</span>
                    </p>
                    <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-faint">{item.time}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </ChartCard>

        <div className="flex flex-col gap-4">
          <ChartCard eyebrow="People" title="Celebrations" description="Birthdays and work anniversaries this week.">
            <ul className="space-y-2.5">
              {BIRTHDAYS.map((person) => (
                <li key={person.name} className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white ring-2 ring-surface"
                    style={{ backgroundColor: person.color }}
                    aria-hidden="true"
                  >
                    {person.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium text-ink">{person.name}</span>
                    <span className="block truncate text-[11px] text-muted">{person.role}</span>
                  </span>
                  <Badge tone={person.date === 'Today' ? 'lime' : 'neutral'}>
                    <Cake className="h-3 w-3" aria-hidden="true" /> {person.date}
                  </Badge>
                </li>
              ))}
            </ul>
          </ChartCard>

          <ChartCard
            eyebrow="Maintenance"
            title="Upcoming service"
            actions={
              <Link to="/assets" className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
                Assets <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          >
            <ul className="space-y-3">
              {MAINTENANCE_SCHEDULE.filter((row) => row.status !== 'Completed')
                .slice(0, 3)
                .map((row) => (
                  <li key={row.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted ring-1 ring-line">
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium text-ink">{row.asset}</span>
                      <span className="block font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted">
                        {row.scheduled} · {row.technician}
                      </span>
                      <Progress value={row.status === 'In progress' ? 55 : 0} tone={row.status === 'In progress' ? 'accent' : 'ink'} className="mt-2 h-1" />
                    </span>
                    <StatusBadge status={row.status} />
                  </li>
                ))}
            </ul>
          </ChartCard>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Production order', to: '/manufacturing', icon: BriefcaseBusiness },
          { label: 'Purchase orders', to: '/procurement', icon: ClipboardList },
          { label: 'Invoices', to: '/sales?view=invoices', icon: ReceiptText },
          { label: 'Warehouse transfers', to: '/warehouses', icon: Boxes },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="surface-card group flex items-center justify-between gap-3 px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-line-strong"
            >
              <span className="flex items-center gap-2.5 text-[12.5px] font-medium text-ink-2 group-hover:text-ink">
                <Icon className="h-4 w-4 text-muted group-hover:text-accent" aria-hidden="true" /> {item.label}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
