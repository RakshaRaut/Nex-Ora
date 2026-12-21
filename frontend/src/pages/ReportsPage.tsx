import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarRange,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency } from '@/lib/utils';
import { askCopilot } from '@/lib/copilot';
import { MONTHLY, REPORTS, SALES_BY_CATEGORY, STOCK_DISTRIBUTION } from '@/data/demo';
import type { ReportDefinition } from '@/types';
import { PageHeader, ChartCard } from '@/components/common';
import { Badge, Button, Modal, Segmented, Select } from '@/components/ui/primitives';
import { StatTile } from '@/components/ui/table';
import { DonutChart, HBarList, Panel, SimpleBarChart, TrendAreaChart } from '@/components/ui/charts';

type Range = '3M' | '6M' | '12M';
type Category = 'All' | ReportDefinition['category'];

const RANGE_LABEL: Record<Range, string> = { '3M': 'Last 3 months', '6M': 'Last 6 months', '12M': 'Last 12 months' };

export function ReportsPage() {
  const [range, setRange] = useState<Range>('12M');
  const [category, setCategory] = useState<Category>('All');
  const [warehouse, setWarehouse] = useState('all');
  const [preview, setPreview] = useState<ReportDefinition | null>(null);

  const months = useMemo(() => {
    const count = range === '3M' ? 3 : range === '6M' ? 6 : 12;
    return MONTHLY.slice(-count);
  }, [range]);

  const series = useMemo(
    () => months.map((m) => ({ month: m.month, revenue: Math.round(m.revenue * 10.4), expenses: Math.round(m.expenses * 10.2), profit: Math.round(m.profit * 10.6) })),
    [months],
  );

  const totals = useMemo(
    () =>
      series.reduce(
        (acc, row) => ({ revenue: acc.revenue + row.revenue, expenses: acc.expenses + row.expenses, profit: acc.profit + row.profit }),
        { revenue: 0, expenses: 0, profit: 0 },
      ),
    [series],
  );

  const margin = totals.revenue ? (totals.profit / totals.revenue) * 100 : 0;

  const filteredReports = category === 'All' ? REPORTS : REPORTS.filter((r) => r.category === category);

  const exportReport = () => {
    downloadCsv(
      `nexora-business-report-${range.toLowerCase()}`,
      ['Month', 'Revenue', 'Expenses', 'Profit'],
      series.map((row) => [row.month, row.revenue, row.expenses, row.profit]),
    );
    toast.success('Report exported', { description: `${RANGE_LABEL[range]} · CSV downloaded.` });
  };

  const generateReport = (report: ReportDefinition) => {
    setPreview(report);
    toast.success('Report generated', { description: `${report.title} · ${RANGE_LABEL[range]}` });
  };

  const printReport = () => {
    toast.success('Print view prepared', { description: 'Use your browser print dialog to save a PDF copy.' });
  };

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" /> Reports & Analytics · Decision intelligence
          </>
        }
        title="Turn raw ERP data into clear decisions."
        description="Interactive report packs across finance, sales, operations and people, ready to export or share."
        actions={
          <>
            <Button variant="secondary" onClick={printReport}>
              <Printer className="h-4 w-4" aria-hidden="true" /> Print
            </Button>
            <Button variant="secondary" onClick={exportReport}>
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Export CSV
            </Button>
            <Button variant="primary" onClick={() => askCopilot('Generate a business report')}>
              <Sparkles className="h-4 w-4 text-lime" aria-hidden="true" /> Ask Copilot
            </Button>
          </>
        }
      />

      {/* Filter bar */}
      <section className="surface-card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
            <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" /> Date range
          </span>
          <Segmented<Range>
            value={range}
            onChange={setRange}
            size="sm"
            options={[
              { value: '3M', label: '3M' },
              { value: '6M', label: '6M' },
              { value: '12M', label: '12M' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} aria-label="Filter by warehouse" className="w-44">
            <option value="all">All warehouses</option>
            <option value="Portland Main">Portland Main</option>
            <option value="Austin Hub">Austin Hub</option>
            <option value="Reno Overflow">Reno Overflow</option>
          </Select>
          <Badge tone="accent">{RANGE_LABEL[range]}</Badge>
        </div>
      </section>

      <section aria-label="Report highlights" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Revenue" value={formatCurrency(totals.revenue, { compact: true })} hint={RANGE_LABEL[range]} icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Expenses" value={formatCurrency(totals.expenses, { compact: true })} hint="Operating and direct" icon={<FileText className="h-4 w-4" aria-hidden="true" />} tone="warning" />
        <StatTile label="Net profit" value={formatCurrency(totals.profit, { compact: true })} hint={`${margin.toFixed(1)}% margin`} icon={<Sparkles className="h-4 w-4" aria-hidden="true" />} tone="success" />
        <StatTile label="Report packs" value={String(REPORTS.length)} hint={`${filteredReports.length} shown`} icon={<FileSpreadsheet className="h-4 w-4" aria-hidden="true" />} tone="lime" />
      </section>

      <div className="mb-6 grid gap-4 xl:grid-cols-12">
        <ChartCard
          eyebrow="Profitability"
          title="Revenue, expenses & profit"
          description={`${RANGE_LABEL[range]} · in USD`}
          className="xl:col-span-8"
        >
          <TrendAreaChart
            data={series}
            xKey="month"
            series={[
              { key: 'revenue', label: 'Revenue', color: '#4f46e5' },
              { key: 'expenses', label: 'Expenses', color: '#f2b866' },
              { key: 'profit', label: 'Profit', color: '#c9f26b' },
            ]}
            height={300}
          />
        </ChartCard>
        <ChartCard eyebrow="Sales mix" title="Revenue by category" description="Share of booked revenue." className="xl:col-span-4">
          <DonutChart
            data={SALES_BY_CATEGORY.map((item) => ({ name: item.name, value: item.value, color: item.color }))}
            centerValue={formatCurrency(SALES_BY_CATEGORY.reduce((sum, i) => sum + i.value, 0), { compact: true })}
            centerLabel="Total"
            height={190}
          />
        </ChartCard>
        <ChartCard eyebrow="Order volume" title="Monthly orders" description="Orders booked per month." className="xl:col-span-5">
          <SimpleBarChart
            data={months.map((m) => ({ month: m.month, orders: m.orders }))}
            xKey="month"
            series={[{ key: 'orders', label: 'Orders', color: '#4f46e5' }]}
            currency={false}
            height={230}
          />
        </ChartCard>
        <Panel title="Inventory valuation" description="Value by stock class." className="xl:col-span-3">
          <HBarList
            items={STOCK_DISTRIBUTION.map((item) => ({ label: item.name, value: item.value, display: formatCurrency(item.value, { compact: true }), color: item.color }))}
          />
        </Panel>
        <Panel title="Report highlights" description="What changed in this period." className="xl:col-span-4">
          <ul className="space-y-3">
            {[
              { title: 'Revenue grew steadily', body: `${series[0]?.month} → ${series[series.length - 1]?.month} rose from ${formatCurrency(series[0]?.revenue ?? 0, { compact: true })} to ${formatCurrency(series[series.length - 1]?.revenue ?? 0, { compact: true })}.` },
              { title: `Margin held at ${margin.toFixed(1)}%`, body: 'Expenses grew slower than revenue across the trailing period.' },
              { title: 'Inventory is concentrated', body: 'Finished goods and raw materials make up the largest share of stock value.' },
            ].map((item) => (
              <li key={item.title} className="rounded-2xl bg-surface-2 p-3.5">
                <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Report catalog */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-ink">Report library</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Finance', 'Sales', 'Operations', 'People'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors',
                category === item ? 'border-accent/30 bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:text-ink',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filteredReports.map((report, index) => (
          <article
            key={report.id}
            className="surface-card group relative flex animate-fade-up flex-col overflow-hidden p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong"
            style={{ animationDelay: `${Math.min(index * 40, 280)}ms` }}
          >
            <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-30" style={{ backgroundColor: report.accent }} aria-hidden="true" />
            <div className="relative flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm" style={{ backgroundColor: report.accent }}>
                <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <Badge tone="neutral">{report.category}</Badge>
            </div>
            <h3 className="relative mt-3.5 text-[14.5px] font-semibold tracking-[-0.02em] text-ink">{report.title}</h3>
            <p className="relative mt-1.5 flex-1 text-[12px] leading-relaxed text-muted">{report.description}</p>
            <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted">{report.updated}</span>
              <button
                type="button"
                onClick={() => generateReport(report)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-medium text-accent transition-colors hover:bg-accent-soft"
              >
                Generate <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title ?? 'Report'}
        description={preview ? `${preview.category} · ${RANGE_LABEL[range]} · ${preview.description}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreview(null)}>
              Close
            </Button>
            <Button variant="secondary" onClick={exportReport}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
            </Button>
            <Button variant="primary" onClick={printReport}>
              <Printer className="h-4 w-4" aria-hidden="true" /> Print
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-surface-2 p-4">
              <p className="eyebrow">Revenue</p>
              <p className="num mt-1.5 text-[20px] font-semibold text-ink">{formatCurrency(totals.revenue, { compact: true })}</p>
            </div>
            <div className="rounded-2xl bg-surface-2 p-4">
              <p className="eyebrow">Expenses</p>
              <p className="num mt-1.5 text-[20px] font-semibold text-ink">{formatCurrency(totals.expenses, { compact: true })}</p>
            </div>
            <div className="rounded-2xl bg-nav p-4 text-white">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-lime">Net profit</p>
              <p className="num mt-1.5 text-[20px] font-semibold">{formatCurrency(totals.profit, { compact: true })}</p>
            </div>
          </div>
          <TrendAreaChart
            data={series}
            xKey="month"
            series={[
              { key: 'revenue', label: 'Revenue', color: '#4f46e5' },
              { key: 'profit', label: 'Profit', color: '#c9f26b' },
            ]}
            height={230}
          />
          <p className="text-[11.5px] leading-relaxed text-muted">
            Preview uses the demo dataset. With the NestJS API connected, reports are generated from validated backend aggregates and respect organization and permission boundaries.
          </p>
        </div>
      </Modal>
    </div>
  );
}
