import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Boxes,
  Building2,
  CheckCircle2,
  Download,
  MapPin,
  PackageCheck,
  Plus,
  Truck,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import {
  TRANSFERS,
  WAREHOUSES,
  WAREHOUSE_LOCATIONS,
  type StockTransfer,
  type TransferStatus,
  type Warehouse,
} from '@/data/modules';
import { PageHeader } from '@/components/common';
import { Badge, Button, Field, Input, Modal, Progress, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { Panel } from '@/components/ui/charts';

type WarehouseView = 'overview' | 'locations' | 'transfers' | 'history';

const FLOW: TransferStatus[] = ['Requested', 'Approved', 'In transit', 'Received'];

const TRANSFER_PRODUCTS = [
  { sku: 'PMP-CX-450', product: 'Centrifugal Pump CX-450' },
  { sku: 'VLV-GT-200', product: 'Gate Valve GT-200' },
  { sku: 'SNR-PT-100', product: 'Pressure Transmitter PT-100' },
  { sku: 'SNR-FL-300', product: 'Flow Sensor FL-300' },
];

const TRANSFER_TONE: Record<TransferStatus, string> = {
  Requested: 'bg-surface-3 text-ink-2',
  Approved: 'bg-info-bg text-info',
  'In transit': 'bg-warning-bg text-warning',
  Received: 'bg-success-bg text-success',
};

export function WarehousesPage() {
  const [viewParam, setView] = useQueryParam('view', 'overview');
  const view = (['overview', 'locations', 'transfers', 'history'].includes(viewParam) ? viewParam : 'overview') as WarehouseView;

  const [warehouses, setWarehouses] = useState<Warehouse[]>(WAREHOUSES);
  const [transfers, setTransfers] = useState<StockTransfer[]>(TRANSFERS);
  const [statusFilter, setStatusFilter] = useState<'all' | TransferStatus>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', city: '', manager: '', capacity: '50' });
  const [transferForm, setTransferForm] = useState({
    from: WAREHOUSES[0].name,
    to: WAREHOUSES[1].name,
    product: 'Centrifugal Pump CX-450',
    sku: 'PMP-CX-450',
    units: '12',
  });

  const totalUnits = warehouses.reduce((sum, w) => sum + w.units, 0);
  const totalValue = warehouses.reduce((sum, w) => sum + w.value, 0);
  const avgCapacity = warehouses.length ? Math.round(warehouses.reduce((sum, w) => sum + w.capacity, 0) / warehouses.length) : 0;
  const openTransfers = transfers.filter((t) => t.status !== 'Received').length;

  const sortedByCapacity = useMemo(() => [...warehouses].sort((a, b) => b.capacity - a.capacity), [warehouses]);

  const createWarehouse = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Name and code are required');
      return;
    }
    const created: Warehouse = {
      id: `WH-0${warehouses.length + 1}`,
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      city: form.city.trim() || 'Unassigned',
      manager: form.manager.trim() || 'Unassigned',
      locations: 0,
      skus: 0,
      units: 0,
      value: 0,
      capacity: Math.min(100, Math.max(0, Number(form.capacity) || 0)),
      status: 'Active',
    };
    setWarehouses((prev) => [...prev, created]);
    setAddOpen(false);
    setForm({ name: '', code: '', city: '', manager: '', capacity: '50' });
    toast.success('Warehouse created', { description: `${created.name} (${created.code}) is ready for stock.` });
  };

  const createTransfer = (event: FormEvent) => {
    event.preventDefault();
    if (transferForm.from === transferForm.to) {
      toast.error('Choose two different warehouses');
      return;
    }
    const units = Math.max(1, Number(transferForm.units) || 1);
    const created: StockTransfer = {
      id: `TR-${5092 + transfers.length - TRANSFERS.length}`,
      from: transferForm.from,
      to: transferForm.to,
      product: transferForm.product,
      sku: transferForm.sku,
      units,
      status: 'Requested',
      requestedBy: 'Aanya Kapoor',
      date: '2026-12-18',
      eta: '2026-12-23',
    };
    setTransfers((prev) => [created, ...prev]);
    setTransferOpen(false);
    toast.success('Transfer requested', { description: `${units} × ${created.product} from ${created.from} to ${created.to}.` });
  };

  const advanceTransfer = (transfer: StockTransfer) => {
    const next = FLOW[Math.min(FLOW.indexOf(transfer.status) + 1, FLOW.length - 1)];
    if (next === transfer.status) return;
    setTransfers((prev) => prev.map((t) => (t.id === transfer.id ? { ...t, status: next } : t)));
    toast.success(`${transfer.id} → ${next}`, { description: next === 'Received' ? `${transfer.units} units added to ${transfer.to}.` : `${transfer.product} · ${transfer.from} → ${transfer.to}` });
  };

  const exportTransfers = () => {
    downloadCsv(
      'nexora-stock-transfers',
      ['ID', 'From', 'To', 'Product', 'SKU', 'Units', 'Status', 'Requested by', 'Date', 'ETA'],
      transfers.map((t) => [t.id, t.from, t.to, t.product, t.sku, t.units, t.status, t.requestedBy, t.date, t.eta]),
    );
    toast.success('Transfers exported to CSV');
  };

  const transferColumns: Column<StockTransfer>[] = [
    {
      key: 'id',
      header: 'Transfer',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">{formatDate(row.date)}</p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      render: (row) => (
        <span className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="font-medium text-ink-2">{row.from}</span>
          <ArrowRight className="h-3 w-3 text-faint" aria-hidden="true" />
          <span className="font-medium text-ink-2">{row.to}</span>
        </span>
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
    { key: 'units', header: 'Units', align: 'right', sortValue: (row) => row.units, render: (row) => <span className="num font-medium text-ink">{formatNumber(row.units)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {FLOW.map((step) => (
            <span
              key={step}
              title={step}
              className={cn(
                'h-1.5 w-4 rounded-full transition-colors',
                FLOW.indexOf(row.status) >= FLOW.indexOf(step) ? (row.status === 'Received' ? 'bg-success' : 'bg-accent') : 'bg-surface-3',
              )}
              aria-hidden="true"
            />
          ))}
          <span className={cn('ml-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium', TRANSFER_TONE[row.status])}>{row.status}</span>
        </div>
      ),
    },
    { key: 'eta', header: 'ETA', sortValue: (row) => row.eta, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.eta)}</span> },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) =>
        row.status !== 'Received' ? (
          <button
            type="button"
            onClick={() => advanceTransfer(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> {FLOW[FLOW.indexOf(row.status) + 1]}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" /> Done
          </span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <WarehouseIcon className="h-3.5 w-3.5" aria-hidden="true" /> Warehouses · Capacity & transfers
          </>
        }
        title="Every location, one source of truth."
        description="Manage storage locations, watch capacity utilisation and move stock between sites with a clear approval trail."
        actions={
          <>
            <Button variant="secondary" onClick={exportTransfers}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="secondary" onClick={() => setTransferOpen(true)}>
              <Truck className="h-4 w-4" aria-hidden="true" /> New transfer
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New warehouse
            </Button>
          </>
        }
      />

      <section aria-label="Warehouse metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Warehouses" value={formatNumber(warehouses.length)} hint={`${warehouses.filter((w) => w.status === 'Active').length} active`} icon={<Building2 className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Units stored" value={formatNumber(totalUnits)} hint="Across all locations" icon={<Boxes className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Inventory value" value={formatCurrency(totalValue)} hint="At purchase cost" icon={<WarehouseIcon className="h-4 w-4" aria-hidden="true" />} tone="info" />
        <StatTile label="Open transfers" value={formatNumber(openTransfers)} hint={`${transfers.length - openTransfers} received this month`} icon={<Truck className="h-4 w-4" aria-hidden="true" />} tone={openTransfers ? 'warning' : 'success'} />
      </section>

      <ViewTabs<WarehouseView>
        value={view}
        onChange={setView}
        options={[
          { value: 'overview', label: 'Overview', count: warehouses.length },
          { value: 'locations', label: 'Locations', count: WAREHOUSE_LOCATIONS.length },
          { value: 'transfers', label: 'Transfers', count: openTransfers },
          { value: 'history', label: 'Transfer history' },
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 xl:col-span-8">
            {warehouses.map((wh) => (
              <article key={wh.id} className="surface-card group relative overflow-hidden p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong">
                <div className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-accent/10 blur-2xl" aria-hidden="true" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-nav font-mono text-[11px] font-semibold text-lime">
                      {wh.code}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-ink">{wh.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> {wh.city}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={wh.status} />
                </div>
                <dl className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-3">
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Units</dt>
                    <dd className="num mt-1 text-[16px] font-semibold text-ink">{formatNumber(wh.units)}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">SKUs</dt>
                    <dd className="num mt-1 text-[16px] font-semibold text-ink">{wh.skus}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Value</dt>
                    <dd className="num mt-1 text-[16px] font-semibold text-ink">{formatCurrency(wh.value, { compact: true })}</dd>
                  </div>
                </dl>
                <div className="relative mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-muted">Capacity used</span>
                    <span className="num font-medium text-ink">{wh.capacity}%</span>
                  </div>
                  <Progress value={wh.capacity} tone={wh.capacity > 85 ? 'danger' : wh.capacity > 60 ? 'accent' : 'success'} label={`${wh.name} capacity`} />
                </div>
                <p className="relative mt-3 text-[11.5px] text-muted">
                  Manager · <span className="font-medium text-ink-2">{wh.manager}</span> · {wh.locations} locations
                </p>
              </article>
            ))}
          </div>
          <div className="xl:col-span-4">
            <Panel title="Capacity leaderboard" description="Utilisation by site.">
              <ul className="space-y-4">
                {sortedByCapacity.map((wh, index) => (
                  <li key={wh.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px]">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-ink-2">
                        <span className="font-mono text-[10px] text-faint">0{index + 1}</span>
                        <span className="truncate">{wh.name}</span>
                      </span>
                      <span className="num shrink-0 text-ink">{wh.capacity}%</span>
                    </div>
                    <Progress value={wh.capacity} tone={wh.capacity > 85 ? 'danger' : wh.capacity > 60 ? 'accent' : 'success'} />
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-2xl bg-surface-2 p-4">
                <p className="eyebrow">Network average</p>
                <p className="num mt-1.5 text-[26px] font-semibold leading-none text-ink">{avgCapacity}%</p>
                <p className="mt-1.5 text-[11.5px] text-muted">Reno Overflow is being reviewed before new stock is assigned.</p>
              </div>
            </Panel>
          </div>
        </div>
      ) : null}

      {view === 'locations' ? (
        <DataTable
          rows={WAREHOUSE_LOCATIONS.map((loc) => ({ ...loc, id: loc.code }))}
          rowKey={(row) => row.code}
          searchKeys={(row) => `${row.code} ${row.zone} ${row.type}`}
          placeholder="Search locations…"
          pageSize={8}
          columns={[
            { key: 'code', header: 'Location', render: (row) => <span className="font-mono font-medium text-ink">{row.code}</span> },
            { key: 'zone', header: 'Zone', render: (row) => <Badge tone="neutral">{row.zone}</Badge> },
            { key: 'type', header: 'Storage type', render: (row) => row.type },
            {
              key: 'occupancy',
              header: 'Occupancy',
              render: (row) => (
                <div className="flex items-center gap-3">
                  <Progress value={row.occupancy} tone={row.occupancy > 85 ? 'danger' : row.occupancy > 65 ? 'accent' : 'success'} className="w-28" label={`${row.code} occupancy`} />
                  <span className="num text-[12px] font-medium text-ink">{row.occupancy}%</span>
                </div>
              ),
            },
          ]}
        />
      ) : null}

      {view === 'transfers' || view === 'history' ? (
        <DataTable<StockTransfer>
          rows={
            view === 'history'
              ? transfers.filter((t) => t.status === 'Received')
              : statusFilter === 'all'
                ? transfers
                : transfers.filter((t) => t.status === statusFilter)
          }
          columns={transferColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.from} ${row.to} ${row.product} ${row.sku}`}
          placeholder="Search transfers…"
          pageSize={6}
          emptyTitle="No transfers yet"
          emptyDescription="Create a transfer to move stock between warehouses."
          toolbar={
            view === 'transfers' ? (
              <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | TransferStatus)} aria-label="Filter transfer status" className="w-36">
                <option value="all">All statuses</option>
                {FLOW.map((step) => (
                  <option key={step} value={step}>
                    {step}
                  </option>
                ))}
              </Select>
            ) : undefined
          }
        />
      ) : null}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New warehouse"
        description="Register a site. You can add locations and managers after creation."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="warehouse-form">
              Create warehouse
            </Button>
          </>
        }
      >
        <form id="warehouse-form" onSubmit={createWarehouse} className="grid gap-4 sm:grid-cols-2">
          <Field label="Warehouse name" htmlFor="wh-name" required className="sm:col-span-2">
            <Input id="wh-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Denver Distribution" required />
          </Field>
          <Field label="Code" htmlFor="wh-code" required>
            <Input id="wh-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="DEN" maxLength={4} required />
          </Field>
          <Field label="City" htmlFor="wh-city">
            <Input id="wh-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Denver, CO" />
          </Field>
          <Field label="Warehouse manager" htmlFor="wh-manager">
            <Input id="wh-manager" value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} placeholder="Diego Alvarez" />
          </Field>
          <Field label="Current utilisation (%)" htmlFor="wh-capacity">
            <Input id="wh-capacity" type="number" min="0" max="100" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="New stock transfer"
        description="Transfers move through Requested → Approved → In transit → Received."
        footer={
          <>
            <Button variant="secondary" onClick={() => setTransferOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="transfer-form">
              Request transfer
            </Button>
          </>
        }
      >
        <form id="transfer-form" onSubmit={createTransfer} className="grid gap-4 sm:grid-cols-2">
          <Field label="From warehouse" htmlFor="tr-from">
            <Select id="tr-from" value={transferForm.from} onChange={(e) => setTransferForm({ ...transferForm, from: e.target.value })}>
              {warehouses.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="To warehouse" htmlFor="tr-to">
            <Select id="tr-to" value={transferForm.to} onChange={(e) => setTransferForm({ ...transferForm, to: e.target.value })}>
              {warehouses.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product" htmlFor="tr-product" className="sm:col-span-2">
            <Select
              id="tr-product"
              value={transferForm.sku}
              onChange={(e) => {
                const match = TRANSFER_PRODUCTS.find((item) => item.sku === e.target.value);
                if (match) setTransferForm({ ...transferForm, sku: match.sku, product: match.product });
              }}
            >
              {TRANSFER_PRODUCTS.map((item) => (
                <option key={item.sku} value={item.sku}>
                  {item.product} · {item.sku}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Units" htmlFor="tr-units">
            <Input id="tr-units" type="number" min="1" value={transferForm.units} onChange={(e) => setTransferForm({ ...transferForm, units: e.target.value })} />
          </Field>
          <Field label="Preferred ETA" htmlFor="tr-eta">
            <Input id="tr-eta" type="date" defaultValue="2026-12-23" />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
