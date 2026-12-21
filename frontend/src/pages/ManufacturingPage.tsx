import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  Factory,
  Gauge,
  Layers,
  Plus,
  Settings2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import {
  BOMS,
  PRODUCTION_ORDERS,
  QUALITY_INSPECTIONS,
  WORK_CENTERS,
  type ProductionOrder,
  type ProductionStatus,
} from '@/data/modules';
import { PageHeader, ChartCard } from '@/components/common';
import { Badge, Button, Field, Input, Modal, Progress, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { HBarList, Panel, SimpleBarChart } from '@/components/ui/charts';

type ManufacturingView = 'overview' | 'boms' | 'orders' | 'workcenters' | 'quality';

const FLOW: ProductionStatus[] = ['Draft', 'Confirmed', 'Materials reserved', 'In production', 'Quality check', 'Completed'];

const PRIORITY_TONE: Record<ProductionOrder['priority'], 'danger' | 'neutral' | 'info'> = {
  High: 'danger',
  Normal: 'neutral',
  Low: 'info',
};

export function ManufacturingPage() {
  const [viewParam, setView] = useQueryParam('view', 'overview');
  const view = (['overview', 'boms', 'orders', 'workcenters', 'quality'].includes(viewParam) ? viewParam : 'overview') as ManufacturingView;

  const [orders, setOrders] = useState<ProductionOrder[]>(PRODUCTION_ORDERS);
  const [expandedBom, setExpandedBom] = useState<string | null>(BOMS[0].id);
  const [statusFilter, setStatusFilter] = useState<'all' | ProductionStatus>('all');
  const [orderOpen, setOrderOpen] = useState(false);
  const [form, setForm] = useState({
    product: BOMS[0].sku,
    quantity: '60',
    workCenter: WORK_CENTERS[0].name,
    start: '2026-12-22',
    due: '2027-01-05',
    priority: 'Normal' as ProductionOrder['priority'],
  });

  const activeOrders = orders.filter((o) => o.status !== 'Completed');
  const planned = orders.reduce((sum, o) => sum + o.quantity, 0);
  const produced = orders.reduce((sum, o) => sum + o.produced, 0);
  const defects = orders.reduce((sum, o) => sum + o.defects, 0);
  const avgUtilization = Math.round(WORK_CENTERS.reduce((sum, w) => sum + w.utilization, 0) / WORK_CENTERS.length);

  const progressSeries = useMemo(
    () =>
      orders
        .filter((o) => o.produced > 0 || o.status === 'In production' || o.status === 'Quality check')
        .map((o) => ({ name: o.id, planned: o.quantity, produced: o.produced })),
    [orders],
  );

  const utilizationItems = WORK_CENTERS.map((wc) => ({
    label: wc.name,
    value: wc.utilization,
    display: `${wc.utilization}%`,
    hint: `${wc.load}/${wc.capacity} h`,
    color: wc.utilization > 90 ? '#f28b6b' : wc.utilization > 70 ? '#4f46e5' : '#67c7b1',
  }));

  const nextStatus = (status: ProductionStatus) => FLOW[Math.min(FLOW.indexOf(status) + 1, FLOW.length - 1)];

  const advanceOrder = (order: ProductionOrder) => {
    const next = nextStatus(order.status);
    if (next === order.status) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: next,
              produced: next === 'Completed' || next === 'Quality check' ? Math.max(o.produced, o.quantity) : o.produced,
            }
          : o,
      ),
    );
    toast.success(`${order.id} → ${next}`, { description: `${order.quantity} × ${order.product}` });
  };

  const createOrder = (event: FormEvent) => {
    event.preventDefault();
    const bom = BOMS.find((b) => b.sku === form.product) ?? BOMS[0];
    const quantity = Math.max(1, Number(form.quantity) || 1);
    const created: ProductionOrder = {
      id: `MO-${2219 + orders.length - PRODUCTION_ORDERS.length}`,
      product: bom.product,
      sku: bom.sku,
      bom: bom.id,
      quantity,
      produced: 0,
      defects: 0,
      workCenter: form.workCenter,
      start: form.start,
      due: form.due,
      status: 'Draft',
      priority: form.priority,
    };
    setOrders((prev) => [created, ...prev]);
    setOrderOpen(false);
    toast.success('Production order created', { description: `${created.id} · ${quantity} × ${bom.product} in Draft.` });
  };

  const exportOrders = () => {
    downloadCsv(
      'nexora-production-orders',
      ['Order', 'Product', 'SKU', 'BOM', 'Planned', 'Produced', 'Defects', 'Work center', 'Start', 'Due', 'Status', 'Priority'],
      orders.map((o) => [o.id, o.product, o.sku, o.bom, o.quantity, o.produced, o.defects, o.workCenter, o.start, o.due, o.status, o.priority]),
    );
    toast.success('Production orders exported to CSV');
  };

  const orderColumns: Column<ProductionOrder>[] = [
    {
      key: 'id',
      header: 'Order',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">{row.bom} · due {formatDate(row.due)}</p>
        </div>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      sortValue: (row) => row.product,
      render: (row) => (
        <div>
          <p className="font-medium text-ink-2">{row.product}</p>
          <p className="font-mono text-[10px] text-muted">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      sortValue: (row) => row.produced / Math.max(1, row.quantity),
      render: (row) => {
        const pct = Math.round((row.produced / Math.max(1, row.quantity)) * 100);
        return (
          <div className="min-w-[130px]">
            <div className="mb-1 flex items-center justify-between gap-2 text-[10.5px]">
              <span className="num font-medium text-ink">
                {formatNumber(row.produced)} / {formatNumber(row.quantity)}
              </span>
              <span className="num text-muted">{pct}%</span>
            </div>
            <Progress value={pct} tone={pct >= 100 ? 'success' : 'accent'} label={`${row.id} progress`} />
          </div>
        );
      },
    },
    { key: 'defects', header: 'Defects', align: 'right', sortValue: (row) => row.defects, render: (row) => <span className={cn('num', row.defects > 0 ? 'font-medium text-danger' : 'text-muted')}>{row.defects}</span> },
    { key: 'workCenter', header: 'Work center', render: (row) => <span className="text-[11.5px] text-muted">{row.workCenter}</span> },
    { key: 'priority', header: 'Priority', render: (row) => <Badge tone={PRIORITY_TONE[row.priority]}>{row.priority}</Badge> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    {
      key: 'flow',
      header: '',
      align: 'right',
      render: (row) =>
        row.status !== 'Completed' ? (
          <button
            type="button"
            onClick={() => advanceOrder(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
          >
            {nextStatus(row.status)} <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Factory className="h-3.5 w-3.5" aria-hidden="true" /> Manufacturing · Production & quality
          </>
        }
        title="From bill of materials to finished goods."
        description="Plan production orders, watch work-centre load and catch defects before they ship."
        actions={
          <>
            <Button variant="secondary" onClick={exportOrders}>
              <Boxes className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="primary" onClick={() => setOrderOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New production order
            </Button>
          </>
        }
      />

      <section aria-label="Manufacturing metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Active production orders" value={formatNumber(activeOrders.length)} hint={`${orders.length} orders in total`} icon={<Factory className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Units planned" value={formatNumber(planned)} hint={`${formatNumber(produced)} produced`} icon={<Layers className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Scrap rate" value={`${planned ? ((defects / planned) * 100).toFixed(1) : '0.0'}%`} hint={`${defects} defective units`} icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />} tone={defects > 5 ? 'danger' : 'success'} />
        <StatTile label="Avg. work-centre load" value={`${avgUtilization}%`} hint={`${WORK_CENTERS.length} work centres`} icon={<Gauge className="h-4 w-4" aria-hidden="true" />} tone={avgUtilization > 85 ? 'warning' : 'info'} />
      </section>

      <ViewTabs<ManufacturingView>
        value={view}
        onChange={setView}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'boms', label: 'Bill of materials', count: BOMS.length },
          { value: 'orders', label: 'Production orders', count: orders.length },
          { value: 'workcenters', label: 'Work centers', count: WORK_CENTERS.length },
          { value: 'quality', label: 'Quality control', count: QUALITY_INSPECTIONS.length },
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Execution" title="Planned vs. produced" description="Units by order with active output." className="xl:col-span-7">
            <SimpleBarChart
              data={progressSeries}
              xKey="name"
              series={[
                { key: 'planned', label: 'Planned', color: '#c4c9d6' },
                { key: 'produced', label: 'Produced', color: '#4f46e5' },
              ]}
              currency={false}
              height={260}
            />
          </ChartCard>
          <Panel title="Work-centre utilisation" description="Load against capacity." className="xl:col-span-5">
            <HBarList items={utilizationItems} />
            <div className="mt-5 rounded-2xl bg-surface-2 p-4">
              <p className="eyebrow">Bottleneck</p>
              <p className="mt-1.5 text-[13px] font-semibold text-ink">Machining Cell 1 · 95% loaded</p>
              <p className="mt-1 text-[11.5px] text-muted">MO-2218 needs 120 units by 27 Dec. Consider moving 20 units to Assembly Line B.</p>
            </div>
          </Panel>
          <Panel
            title="Live production floor"
            description="Orders in progress and their completion progress."
            className="xl:col-span-12"
            actions={
              <Button size="sm" variant="secondary" onClick={() => setView('orders')}>
                All orders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            }
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {activeOrders.slice(0, 3).map((order) => {
                const pct = Math.round((order.produced / Math.max(1, order.quantity)) * 100);
                return (
                  <article key={order.id} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium text-muted">{order.id}</p>
                        <p className="mt-0.5 truncate text-[13px] font-semibold text-ink">{order.product}</p>
                      </div>
                      <StatusBadge status={order.status.toLowerCase()} />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between text-[11.5px]">
                      <span className="text-muted">{order.workCenter}</span>
                      <span className="num font-medium text-ink">{order.produced} / {order.quantity}</span>
                    </div>
                    <Progress value={pct} tone={pct >= 100 ? 'success' : 'accent'} className="mt-2" label={`${order.id} progress`} />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-muted">Due {formatDate(order.due)}</span>
                      <Button size="sm" variant="secondary" onClick={() => advanceOrder(order)}>
                        {nextStatus(order.status)}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </Panel>
        </div>
      ) : null}

      {view === 'boms' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {BOMS.map((bom) => {
            const open = expandedBom === bom.id;
            return (
              <article key={bom.id} className="surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedBom(open ? null : bom.id)}
                  aria-expanded={open}
                  className="flex w-full items-center gap-3 p-5 text-left transition-colors hover:bg-surface-2/50"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nav text-lime">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink">{bom.product}</span>
                      <Badge tone="neutral">{bom.version}</Badge>
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-muted">
                      {bom.id} · {bom.sku} · output {bom.outputQty}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="num block text-[14px] font-semibold text-ink">{formatCurrency(bom.unitCost)}</span>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-muted">unit cost</span>
                  </span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
                </button>
                {open ? (
                  <div className="border-t border-line px-5 pb-5 pt-4">
                    <table className="w-full text-[12.5px]">
                      <thead>
                        <tr className="text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">
                          <th className="pb-2 font-medium">Material</th>
                          <th className="pb-2 text-right font-medium">Qty</th>
                          <th className="pb-2 text-right font-medium">Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bom.materials.map((material) => (
                          <tr key={material.name} className="border-t border-line/70">
                            <td className="py-2.5 text-ink-2">{material.name}</td>
                            <td className="num py-2.5 text-right text-muted">
                              {material.qty} {material.unit}
                            </td>
                            <td className="num py-2.5 text-right font-medium text-ink">{formatCurrency(material.cost)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-line-strong">
                          <td className="pt-3 text-[12px] font-semibold text-ink" colSpan={2}>
                            Total material cost
                          </td>
                          <td className="num pt-3 text-right text-[13.5px] font-semibold text-ink">{formatCurrency(bom.materials.reduce((sum, m) => sum + m.cost * m.qty, 0))}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-2 px-4 py-3">
                      <span className="flex items-center gap-2 text-[12px] text-ink-2">
                        <BadgeCheck className="h-4 w-4 text-success" aria-hidden="true" /> {bom.active ? 'Active BOM' : 'Inactive'}
                      </span>
                      <Button size="sm" variant="secondary" onClick={() => setOrderOpen(true)}>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New order from BOM
                      </Button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}

      {view === 'orders' ? (
        <DataTable<ProductionOrder>
          rows={statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)}
          columns={orderColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.product} ${row.sku} ${row.workCenter}`}
          placeholder="Search production orders…"
          pageSize={6}
          toolbar={
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductionStatus)} aria-label="Filter production status" className="w-48">
              <option value="all">All statuses</option>
              {FLOW.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      {view === 'workcenters' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {WORK_CENTERS.map((wc) => (
            <article key={wc.id} className="surface-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Settings2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] text-muted">{wc.id} · {wc.plant}</p>
                    <h3 className="text-[14.5px] font-semibold tracking-[-0.02em] text-ink">{wc.name}</h3>
                  </div>
                </div>
                <StatusBadge status={wc.status.toLowerCase()} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-3">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Capacity</dt>
                  <dd className="num mt-1 text-[16px] font-semibold text-ink">{wc.capacity} h</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Load</dt>
                  <dd className="num mt-1 text-[16px] font-semibold text-ink">{wc.load} h</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Free</dt>
                  <dd className="num mt-1 text-[16px] font-semibold text-success">{Math.max(0, wc.capacity - wc.load)} h</dd>
                </div>
              </dl>
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted">Utilisation</span>
                  <span className="num font-medium text-ink">{wc.utilization}%</span>
                </div>
                <Progress value={wc.utilization} tone={wc.utilization > 90 ? 'danger' : wc.utilization > 70 ? 'accent' : 'success'} label={`${wc.name} utilisation`} />
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {view === 'quality' ? (
        <DataTable
          rows={QUALITY_INSPECTIONS.map((row) => ({ ...row, passRate: Math.round((row.passed / Math.max(1, row.inspected)) * 100) }))}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.order} ${row.product} ${row.inspector}`}
          placeholder="Search inspections…"
          pageSize={6}
          columns={[
            { key: 'id', header: 'Inspection', render: (row) => <div><p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p><p className="font-mono text-[10px] text-muted">{row.order} · {formatDate(row.date)}</p></div> },
            { key: 'product', header: 'Product', render: (row) => <span className="font-medium text-ink-2">{row.product}</span> },
            { key: 'inspected', header: 'Inspected', align: 'right', render: (row) => <span className="num">{row.inspected}</span> },
            { key: 'passed', header: 'Passed', align: 'right', render: (row) => <span className="num font-medium text-success">{row.passed}</span> },
            { key: 'failed', header: 'Failed', align: 'right', render: (row) => <span className={cn('num font-medium', row.failed ? 'text-danger' : 'text-muted')}>{row.failed}</span> },
            {
              key: 'rate',
              header: 'Pass rate',
              render: (row) => (
                <div className="flex items-center gap-2.5">
                  <Progress value={row.passRate} tone={row.passRate >= 98 ? 'success' : 'warning'} className="w-24" label={`${row.id} pass rate`} />
                  <span className="num text-[11.5px] font-medium text-ink">{row.passRate}%</span>
                </div>
              ),
            },
            { key: 'inspector', header: 'Inspector', render: (row) => <span className="text-[11.5px] text-muted">{row.inspector}</span> },
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
          ]}
        />
      ) : null}

      <Modal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        title="New production order"
        description="Choose a product and work centre. Materials are checked when you confirm the order."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOrderOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="mo-form">
              Create order
            </Button>
          </>
        }
      >
        <form id="mo-form" onSubmit={createOrder} className="grid gap-4 sm:grid-cols-2">
          <Field label="Product" htmlFor="mo-product" className="sm:col-span-2">
            <Select id="mo-product" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })}>
              {BOMS.map((bom) => (
                <option key={bom.id} value={bom.sku}>
                  {bom.product} · {bom.sku}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity" htmlFor="mo-qty" required>
            <Input id="mo-qty" type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
          </Field>
          <Field label="Priority" htmlFor="mo-priority">
            <Select id="mo-priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ProductionOrder['priority'] })}>
              {(['High', 'Normal', 'Low'] as const).map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Work center" htmlFor="mo-wc" className="sm:col-span-2">
            <Select id="mo-wc" value={form.workCenter} onChange={(e) => setForm({ ...form, workCenter: e.target.value })}>
              {WORK_CENTERS.map((wc) => (
                <option key={wc.id} value={wc.name}>
                  {wc.name} · {wc.utilization}% loaded
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Start date" htmlFor="mo-start">
            <Input id="mo-start" type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
          </Field>
          <Field label="Due date" htmlFor="mo-due">
            <Input id="mo-due" type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          </Field>
        </form>
      </Modal>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-muted">
        <Activity className="h-3.5 w-3.5" aria-hidden="true" /> Machine telemetry and predictive maintenance plug in through the asset module.
      </p>
    </div>
  );
}
