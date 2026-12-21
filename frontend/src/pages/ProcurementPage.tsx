import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  ClipboardList,
  Download,
  FilePlus2,
  PackageCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { MONTHLY, PURCHASE_ORDERS, SUPPLIERS } from '@/data/demo';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { advancePurchaseOrder, listPurchaseOrders } from '@/lib/erp-api';
import { REQUISITIONS, type Requisition, type RequisitionStatus } from '@/data/modules';
import type { PurchaseOrder, PurchaseStatus, Supplier } from '@/types';
import { PageHeader, ChartCard } from '@/components/common';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import { Badge, Button, Field, Input, Modal, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { HBarList, Panel, SimpleBarChart } from '@/components/ui/charts';

type ProcurementView = 'overview' | 'suppliers' | 'requisitions' | 'orders' | 'receiving';

const PO_FLOW: PurchaseStatus[] = ['Draft', 'Submitted', 'Approved', 'Sent to supplier', 'Partially received', 'Received', 'Closed'];

const SUPPLIER_TONE: Record<Supplier['status'], 'success' | 'warning' | 'danger'> = {
  Active: 'success',
  'Under review': 'warning',
  Paused: 'danger',
};

export function ProcurementPage() {
  const [viewParam, setView] = useQueryParam('view', USE_DEMO_ERP_DATA ? 'overview' : 'orders');
  const availableViews: ProcurementView[] = USE_DEMO_ERP_DATA ? ['overview', 'suppliers', 'requisitions', 'orders', 'receiving'] : ['orders'];
  const view = (availableViews.includes(viewParam as ProcurementView) ? viewParam : USE_DEMO_ERP_DATA ? 'overview' : 'orders') as ProcurementView;

  const [suppliers] = useState<Supplier[]>(USE_DEMO_ERP_DATA ? SUPPLIERS : []);
  const [requisitions, setRequisitions] = useState<Requisition[]>(USE_DEMO_ERP_DATA ? REQUISITIONS : []);
  const [orders, setOrders] = useState<PurchaseOrder[]>(USE_DEMO_ERP_DATA ? PURCHASE_ORDERS : []);
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PurchaseStatus>('all');
  const [reqOpen, setReqOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState<PurchaseOrder | null>(null);
  const [receivedQty, setReceivedQty] = useState('1');
  const [damagedQty, setDamagedQty] = useState('0');
  const [reqForm, setReqForm] = useState({
    title: '',
    department: 'Production',
    items: '3',
    value: '12500',
    neededBy: '2027-01-10',
    justification: '',
  });

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void listPurchaseOrders()
      .then(setOrders)
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const openOrders = orders.filter((o) => o.status !== 'Closed' && o.status !== 'Received');
  const committed = openOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingReqs = requisitions.filter((r) => r.status === 'Submitted' || r.status === 'Draft');
  const avgRating = suppliers.length ? suppliers.reduce((sum, s) => sum + s.rating, 0) / suppliers.length : 0;

  const supplierSpend = useMemo(
    () =>
      [...suppliers]
        .sort((a, b) => b.spend - a.spend)
        .map((s) => ({ label: s.name, value: s.spend, display: formatCurrency(s.spend, { compact: true }), hint: `${s.rating.toFixed(1)}★` })),
    [suppliers],
  );

  const purchaseSeries = useMemo(
    () => MONTHLY.slice(-6).map((m) => ({ month: m.month, purchases: m.purchases, sales: m.revenue })),
    [],
  );

  const receivingQueue = orders.filter((o) => ['Sent to supplier', 'Partially received', 'Approved'].includes(o.status));

  const nextStatus = (status: PurchaseStatus) => PO_FLOW[Math.min(PO_FLOW.indexOf(status) + 1, PO_FLOW.length - 1)];

  const advanceOrder = async (order: PurchaseOrder) => {
    const next = nextStatus(order.status);
    if (next === order.status) return;
    if (!USE_DEMO_ERP_DATA) {
      if (!order.apiId || (order.status !== 'Draft' && order.status !== 'Submitted')) {
        toast.error(`This purchase order cannot be advanced through the available API actions.`);
        return;
      }
      try {
        const updated = await advancePurchaseOrder(order.apiId, order.status === 'Draft' ? 'SUBMITTED' : 'APPROVED');
        setOrders((prev) => prev.map((item) => (item.apiId === updated.apiId ? updated : item)));
        toast.success(`${order.id} → ${updated.status}`);
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    toast.success(`${order.id} → ${next}`, { description: `${order.supplier} · ${formatCurrency(order.total)}` });
  };

  const decideRequisition = (req: Requisition, status: RequisitionStatus) => {
    setRequisitions((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
    toast.success(status === 'Approved' ? 'Requisition approved' : 'Requisition rejected', { description: `${req.id} · ${req.title}` });
  };

  const createRequisition = (event: FormEvent) => {
    event.preventDefault();
    if (!reqForm.title.trim()) {
      toast.error('Add a short title for the request');
      return;
    }
    const created: Requisition = {
      id: `REQ-${2049 + requisitions.length - REQUISITIONS.length}`,
      title: reqForm.title.trim(),
      requester: 'Aanya Kapoor',
      department: reqForm.department,
      items: Math.max(1, Number(reqForm.items) || 1),
      value: Math.max(0, Number(reqForm.value) || 0),
      status: 'Submitted',
      date: '2026-12-18',
      neededBy: reqForm.neededBy,
    };
    setRequisitions((prev) => [created, ...prev]);
    setReqOpen(false);
    setReqForm({ title: '', department: 'Production', items: '3', value: '12500', neededBy: '2027-01-10', justification: '' });
    toast.success('Requisition submitted', { description: `${created.id} is waiting for approval.` });
  };

  const submitReceipt = (event: FormEvent) => {
    event.preventDefault();
    if (!receiveOpen) return;
    const received = Math.max(0, Number(receivedQty) || 0);
    const damaged = Math.max(0, Number(damagedQty) || 0);
    if (received <= 0) {
      toast.error('Enter the quantity you received');
      return;
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === receiveOpen.id
          ? { ...o, status: damaged > 0 || received < o.items ? 'Partially received' : 'Received' }
          : o,
      ),
    );
    toast.success(`Goods receipt recorded for ${receiveOpen.id}`, {
      description: `${received} received${damaged ? ` · ${damaged} damaged reported` : ''}. Stock and payables will update.`,
    });
    setReceiveOpen(null);
    setReceivedQty('1');
    setDamagedQty('0');
  };

  const exportOrders = () => {
    downloadCsv(
      'nexora-purchase-orders',
      ['PO', 'Supplier', 'Order date', 'Expected', 'Items', 'Total', 'Status', 'Owner'],
      orders.map((o) => [o.id, o.supplier, o.date, o.expected, o.items, o.total, o.status, o.owner]),
    );
    toast.success('Purchase orders exported to CSV');
  };

  const supplierColumns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft font-mono text-[10px] font-semibold text-accent">
            {row.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="truncate text-[11px] text-muted">{row.category}</p>
          </div>
        </div>
      ),
    },
    { key: 'contact', header: 'Contact', render: (row) => <div><p className="text-ink-2">{row.contact}</p><p className="text-[11px] text-muted">{row.email}</p></div> },
    { key: 'terms', header: 'Terms', render: (row) => <Badge tone="neutral">{row.terms}</Badge> },
    {
      key: 'rating',
      header: 'Rating',
      sortValue: (row) => row.rating,
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-mono text-[11.5px] font-medium text-ink">
          <Star className="h-3 w-3 fill-warning text-warning" aria-hidden="true" /> {row.rating.toFixed(1)}
        </span>
      ),
    },
    { key: 'spend', header: 'Spend', align: 'right', sortValue: (row) => row.spend, render: (row) => <span className="num font-medium text-ink">{formatCurrency(row.spend)}</span> },
    { key: 'status', header: 'Status', render: (row) => <Badge tone={SUPPLIER_TONE[row.status]}>{row.status}</Badge> },
  ];

  const reqColumns: Column<Requisition>[] = [
    {
      key: 'id',
      header: 'Request',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="text-[11.5px] text-ink-2">{row.title}</p>
        </div>
      ),
    },
    { key: 'requester', header: 'Requester', render: (row) => <span className="text-ink-2">{row.requester}</span> },
    { key: 'department', header: 'Department', render: (row) => <Badge tone="neutral">{row.department}</Badge> },
    { key: 'items', header: 'Items', align: 'right', sortValue: (row) => row.items, render: (row) => row.items },
    { key: 'value', header: 'Value', align: 'right', sortValue: (row) => row.value, render: (row) => <span className="num font-medium text-ink">{formatCurrency(row.value)}</span> },
    { key: 'needed', header: 'Needed by', sortValue: (row) => row.neededBy, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.neededBy)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.status === 'Submitted' ? (
          <span className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => decideRequisition(row, 'Approved')}
              className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-success transition-colors hover:border-success/30 hover:bg-success-bg"
            >
              <Check className="h-3 w-3" aria-hidden="true" /> Approve
            </button>
            <button
              type="button"
              onClick={() => decideRequisition(row, 'Rejected')}
              className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-danger transition-colors hover:border-danger/30 hover:bg-danger-bg"
            >
              <X className="h-3 w-3" aria-hidden="true" /> Reject
            </button>
          </span>
        ) : null,
    },
  ];

  const poColumns: Column<PurchaseOrder>[] = [
    {
      key: 'id',
      header: 'PO number',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="text-[11px] text-muted">{row.items} lines{USE_DEMO_ERP_DATA ? ` · ${row.owner}` : ''}</p>
        </div>
      ),
    },
    { key: 'supplier', header: 'Supplier', sortValue: (row) => row.supplier, render: (row) => <span className="font-medium text-ink-2">{row.supplier}</span> },
    { key: 'date', header: 'Ordered', sortValue: (row) => row.date, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.date)}</span> },
    ...(USE_DEMO_ERP_DATA ? [{ key: 'expected' as const, header: 'Expected', sortValue: (row: PurchaseOrder) => row.expected, render: (row: PurchaseOrder) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.expected)}</span> }] : []),
    { key: 'total', header: 'Total', align: 'right', sortValue: (row) => row.total, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.total)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    {
      key: 'flow',
      header: '',
      align: 'right',
      render: (row) =>
        (USE_DEMO_ERP_DATA
          ? row.status !== 'Received' && row.status !== 'Closed'
          : row.status === 'Draft' || row.status === 'Submitted') ? (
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
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> Procurement · Suppliers & purchase orders
          </>
        }
        title="Buy smarter. Never chase a PO again."
        description={USE_DEMO_ERP_DATA ? 'Compare supplier performance, approve requisitions and receive goods against every purchase order.' : 'Review purchase orders and persist submission or approval actions supported by the API.'}
        actions={
          <>
            <Button variant="secondary" onClick={exportOrders}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            {USE_DEMO_ERP_DATA ? <Button variant="primary" onClick={() => setReqOpen(true)}>
              <FilePlus2 className="h-4 w-4" aria-hidden="true" /> New requisition
            </Button> : null}
          </>
        }
      />

      {USE_DEMO_ERP_DATA ? <section aria-label="Procurement metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Open purchase orders" value={formatNumber(openOrders.length)} hint={`${formatCurrency(committed)} committed`} icon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Awaiting approval" value={formatNumber(pendingReqs.length)} hint="Requisitions in review" icon={<ClipboardList className="h-4 w-4" aria-hidden="true" />} tone={pendingReqs.length ? 'warning' : 'success'} />
        <StatTile label="Active suppliers" value={formatNumber(suppliers.filter((s) => s.status === 'Active').length)} hint={`${suppliers.length} in the network`} icon={<Truck className="h-4 w-4" aria-hidden="true" />} tone="info" />
        <StatTile label="Avg. supplier rating" value={`${avgRating.toFixed(1)} / 5`} hint="Quality & delivery score" icon={<Star className="h-4 w-4" aria-hidden="true" />} tone="lime" />
      </section> : <ApiDataNotice>Live API data: purchase orders are stored in PostgreSQL. Draft orders can be submitted and submitted orders approved; supplier management, requisitions, and goods receipt are not supported by the current API.</ApiDataNotice>}

      <ViewTabs<ProcurementView>
        value={view}
        onChange={setView}
        options={[
          ...(USE_DEMO_ERP_DATA ? [{ value: 'overview' as const, label: 'Overview' }, { value: 'suppliers' as const, label: 'Suppliers', count: suppliers.length }, { value: 'requisitions' as const, label: 'Requisitions', count: pendingReqs.length }] : []),
          { value: 'orders', label: 'Purchase orders', count: orders.length },
          ...(USE_DEMO_ERP_DATA ? [{ value: 'receiving' as const, label: 'Goods received', count: receivingQueue.length }] : []),
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Trend" title="Purchases vs. sales" description="Monthly purchasing spend against revenue, last 6 months." className="xl:col-span-7">
            <SimpleBarChart
              data={purchaseSeries}
              xKey="month"
              series={[
                { key: 'purchases', label: 'Purchases', color: '#4f46e5' },
                { key: 'sales', label: 'Sales', color: '#c9f26b' },
              ]}
              height={260}
            />
          </ChartCard>
          <Panel title="Spend by supplier" description="Lifetime spend and rating." className="xl:col-span-5">
            <HBarList items={supplierSpend} />
          </Panel>
          <Panel
            title="Orders needing action"
            description="Next step for each open order."
            className="xl:col-span-12"
            actions={
              <Button size="sm" variant="secondary" onClick={() => setView('orders')}>
                All orders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            }
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {openOrders.slice(0, 3).map((order) => (
                <div key={order.id} className="flex flex-col rounded-2xl border border-line bg-surface-2/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-semibold text-ink">{order.id}</span>
                    <StatusBadge status={order.status.toLowerCase()} />
                  </div>
                  <p className="mt-2 text-[13px] font-medium text-ink">{order.supplier}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {order.items} lines · expected {formatDate(order.expected)}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                    <span className="num text-[14px] font-semibold text-ink">{formatCurrency(order.total)}</span>
                    <Button size="sm" variant="secondary" onClick={() => advanceOrder(order)}>
                      {nextStatus(order.status)}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {view === 'suppliers' ? (
        <DataTable<Supplier>
          rows={supplierFilter === 'all' ? suppliers : suppliers.filter((s) => s.status === supplierFilter)}
          columns={supplierColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.name} ${row.contact} ${row.email} ${row.category}`}
          placeholder="Search suppliers…"
          pageSize={6}
          toolbar={
            <Select value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)} aria-label="Filter suppliers" className="w-40">
              <option value="all">All suppliers</option>
              {['Active', 'Under review', 'Paused'].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      {view === 'requisitions' ? (
        <DataTable<Requisition>
          rows={requisitions}
          columns={reqColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.title} ${row.requester} ${row.department}`}
          placeholder="Search requisitions…"
          pageSize={6}
        />
      ) : null}

      {view === 'orders' ? (
        <DataTable<PurchaseOrder>
          rows={statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)}
          columns={poColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.supplier} ${row.owner}`}
          placeholder="Search purchase orders…"
          pageSize={6}
          toolbar={
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | PurchaseStatus)} aria-label="Filter order status" className="w-44">
              <option value="all">All statuses</option>
              {PO_FLOW.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      {view === 'receiving' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {receivingQueue.map((order) => (
            <article key={order.id} className="surface-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-medium text-muted">{order.id}</p>
                  <h3 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">{order.supplier}</h3>
                  <p className="mt-0.5 text-[11.5px] text-muted">Expected {formatDate(order.expected)} · {order.items} line items</p>
                </div>
                <StatusBadge status={order.status.toLowerCase()} />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
                <span className="num text-[18px] font-semibold text-ink">{formatCurrency(order.total)}</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => advanceOrder(order)}>
                    {nextStatus(order.status)}
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setReceiveOpen(order);
                      setReceivedQty(String(order.items));
                    }}
                  >
                    <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" /> Record receipt
                  </Button>
                </div>
              </div>
            </article>
          ))}
          {receivingQueue.length === 0 ? (
            <div className="surface-card col-span-full p-10 text-center">
              <PackageCheck className="mx-auto h-6 w-6 text-success" aria-hidden="true" />
              <p className="mt-3 text-[13.5px] font-semibold text-ink">All caught up</p>
              <p className="mt-1 text-[12px] text-muted">No deliveries are waiting to be received.</p>
            </div>
          ) : null}
        </div>
      ) : null}

      <Modal
        open={reqOpen}
        onClose={() => setReqOpen(false)}
        title="New purchase requisition"
        description="Requests go to a manager before a purchase order is raised."
        footer={
          <>
            <Button variant="secondary" onClick={() => setReqOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="req-form">
              Submit for approval
            </Button>
          </>
        }
      >
        <form id="req-form" onSubmit={createRequisition} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="req-title" required className="sm:col-span-2">
            <Input id="req-title" value={reqForm.title} onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })} placeholder="Replenishment · sensors" required />
          </Field>
          <Field label="Department" htmlFor="req-dept">
            <Select id="req-dept" value={reqForm.department} onChange={(e) => setReqForm({ ...reqForm, department: e.target.value })}>
              {['Production', 'Procurement', 'Operations', 'Sales', 'Finance'].map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Needed by" htmlFor="req-needed">
            <Input id="req-needed" type="date" value={reqForm.neededBy} onChange={(e) => setReqForm({ ...reqForm, neededBy: e.target.value })} />
          </Field>
          <Field label="Line items" htmlFor="req-items">
            <Input id="req-items" type="number" min="1" value={reqForm.items} onChange={(e) => setReqForm({ ...reqForm, items: e.target.value })} />
          </Field>
          <Field label="Estimated value (USD)" htmlFor="req-value">
            <Input id="req-value" type="number" min="0" value={reqForm.value} onChange={(e) => setReqForm({ ...reqForm, value: e.target.value })} />
          </Field>
          <Field label="Justification" htmlFor="req-reason" className="sm:col-span-2">
            <Textarea id="req-reason" value={reqForm.justification} onChange={(e) => setReqForm({ ...reqForm, justification: e.target.value })} placeholder="Stock falls below reorder level before the next delivery window." />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(receiveOpen)}
        onClose={() => setReceiveOpen(null)}
        title="Record goods receipt"
        description={receiveOpen ? `${receiveOpen.id} · ${receiveOpen.supplier} · ${receiveOpen.items} line items` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReceiveOpen(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="receipt-form">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Post receipt
            </Button>
          </>
        }
      >
        <form id="receipt-form" onSubmit={submitReceipt} className="grid gap-4 sm:grid-cols-2">
          <Field label="Quantity received" htmlFor="recv-qty" required>
            <Input id="recv-qty" type="number" min="0" value={receivedQty} onChange={(e) => setReceivedQty(e.target.value)} />
          </Field>
          <Field label="Damaged / rejected" htmlFor="recv-damaged">
            <Input id="recv-damaged" type="number" min="0" value={damagedQty} onChange={(e) => setDamagedQty(e.target.value)} />
          </Field>
          <div className="rounded-2xl bg-surface-2 p-4 sm:col-span-2">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-muted" aria-hidden="true" />
              <p className="text-[12px] font-medium text-ink-2">Goods receipt note will be created automatically</p>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Received quantities update inventory. Damaged units are flagged and excluded from available stock. Partial receipts keep the order open.
            </p>
          </div>
        </form>
      </Modal>

      <p className="mt-4 text-center text-[11.5px] text-muted">
        {suppliers.length} suppliers · {formatNumber(orders.length)} purchase orders · demo data
      </p>
    </div>
  );
}
