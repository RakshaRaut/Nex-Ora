import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Download,
  HeartPulse,
  MapPin,
  Plus,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import {
  ASSETS,
  MAINTENANCE_REQUEST,
  MAINTENANCE_SCHEDULE,
  type Asset,
  type AssetStatus,
} from '@/data/modules';
import { PageHeader, ChartCard } from '@/components/common';
import { Badge, Button, Drawer, Field, Input, Modal, Progress, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, InfoRow, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { DonutChart, HBarList, Panel } from '@/components/ui/charts';

type AssetView = 'overview' | 'registry' | 'maintenance';

const HEALTH_COLOR = (health: number) => (health >= 85 ? 'success' : health >= 65 ? 'warning' : 'danger') as 'success' | 'warning' | 'danger';

const CONDITION = [
  { name: 'Operational', value: 0, color: '#16a34a' },
  { name: 'Maintenance due', value: 0, color: '#d97706' },
  { name: 'In maintenance', value: 0, color: '#2563eb' },
  { name: 'Retired', value: 0, color: '#94a3b8' },
];

export function AssetsPage() {
  const [viewParam, setView] = useQueryParam('view', 'overview');
  const view = (['overview', 'registry', 'maintenance'].includes(viewParam) ? viewParam : 'overview') as AssetView;

  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all');
  const [selected, setSelected] = useState<Asset | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [requests, setRequests] = useState<
    { id: string; asset: string; title: string; description: string; priority: 'High' | 'Normal' | 'Low'; requestedBy: string; status: 'Pending' | 'Approved' | 'Completed' }[]
  >([
    {
      id: 'MR-312',
      asset: MAINTENANCE_REQUEST.asset,
      title: MAINTENANCE_REQUEST.title,
      description: MAINTENANCE_REQUEST.description,
      priority: MAINTENANCE_REQUEST.priority,
      requestedBy: MAINTENANCE_REQUEST.requestedBy,
      status: 'Pending',
    },
  ]);
  const [schedule, setSchedule] = useState(MAINTENANCE_SCHEDULE);
  const [form, setForm] = useState({ name: '', category: 'Production equipment', location: 'Portland Plant', assignedTo: '', value: '15000', serial: '' });

  const totalValue = ASSETS.reduce((sum, a) => sum + a.value, 0);
  const operational = ASSETS.filter((a) => a.status === 'Operational').length;
  const dueSoon = ASSETS.filter((a) => a.status === 'Maintenance due').length;
  const avgHealth = Math.round(ASSETS.reduce((sum, a) => sum + a.health, 0) / ASSETS.length);

  const conditionMix = useMemo(
    () =>
      CONDITION.map((item) => ({
        ...item,
        value: ASSETS.filter((a) => a.status === item.name).length,
      })).filter((item) => item.value > 0),
    [],
  );

  const categoryValue = useMemo(() => {
    const map = new Map<string, number>();
    for (const asset of ASSETS) map.set(asset.category, (map.get(asset.category) ?? 0) + asset.value);
    return [...map.entries()]
      .map(([label, value]) => ({ label, value, display: formatCurrency(value, { compact: true }) }))
      .sort((a, b) => b.value - a.value);
  }, []);

  const latestHealth = useMemo(
    () => [...ASSETS].sort((a, b) => a.health - b.health).slice(0, 5).map((a) => ({ label: a.name, value: a.health, display: `${a.health}%`, color: a.health >= 85 ? '#16a34a' : a.health >= 65 ? '#d97706' : '#dc2626' })),
    [],
  );

  const finishRequest = (id: string) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'Approved' } : r)));
    setSchedule((prev) => [
      { id: `MS-${505 + schedule.length}`, asset: selected?.name ?? 'AST-041', type: 'Corrective', scheduled: '2026-12-22', technician: 'Noah Williams', status: 'Scheduled', notes: MAINTENANCE_REQUEST.title },
      ...prev,
    ]);
    toast.success('Maintenance request approved', { description: 'A work order was added to the maintenance schedule.' });
  };

  const createAsset = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error('Asset name is required');
      return;
    }
    toast.success('Asset registered', { description: `${form.name.trim()} added to the registry. Connect the NestJS API to persist it.` });
    setAddOpen(false);
    setForm({ name: '', category: 'Production equipment', location: 'Portland Plant', assignedTo: '', value: '15000', serial: '' });
  };

  const exportAssets = () => {
    downloadCsv(
      'nexora-assets',
      ['ID', 'Name', 'Category', 'Location', 'Assigned to', 'Serial', 'Purchased', 'Value', 'Warranty until', 'Next service', 'Health', 'Status'],
      ASSETS.map((a) => [a.id, a.name, a.category, a.location, a.assignedTo, a.serial, a.purchased, a.value, a.warrantyUntil, a.nextService, a.health, a.status]),
    );
    toast.success('Asset registry exported to CSV');
  };

  const assetColumns: Column<Asset>[] = [
    {
      key: 'name',
      header: 'Asset',
      sortValue: (row) => row.name,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="font-mono text-[10px] text-muted">{row.id} · {row.serial}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', sortValue: (row) => row.category, render: (row) => <Badge tone="neutral">{row.category}</Badge> },
    { key: 'location', header: 'Location', render: (row) => <span className="text-[11.5px] text-muted">{row.location}</span> },
    { key: 'assignedTo', header: 'Assigned to', render: (row) => row.assignedTo },
    {
      key: 'health',
      header: 'Health',
      sortValue: (row) => row.health,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Progress value={row.health} tone={HEALTH_COLOR(row.health)} className="w-20" label={`${row.name} health`} />
          <span className="num text-[11.5px] font-medium text-ink">{row.health}%</span>
        </div>
      ),
    },
    { key: 'value', header: 'Value', align: 'right', sortValue: (row) => row.value, render: (row) => <span className="num font-medium text-ink">{formatCurrency(row.value)}</span> },
    { key: 'nextService', header: 'Next service', sortValue: (row) => row.nextService, render: (row) => <span className="font-mono text-[10.5px] text-muted">{row.nextService === '—' ? '—' : formatDate(row.nextService)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> Asset Management · Equipment & maintenance
          </>
        }
        title="Keep every machine running longer."
        description="Track condition, warranty and service history across plants. Telemetry is prepared for ThingsBoard and Socket.IO."
        actions={
          <>
            <Button variant="secondary" onClick={exportAssets}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Register asset
            </Button>
          </>
        }
      />

      <section aria-label="Asset metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Assets tracked" value={formatNumber(ASSETS.length)} hint={`${operational} operational`} icon={<Wrench className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Registry value" value={formatCurrency(totalValue, { compact: true })} hint="Acquisition cost" icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Maintenance due" value={formatNumber(dueSoon)} hint={`${schedule.filter((s) => s.status === 'Scheduled').length} scheduled visits`} icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />} tone={dueSoon ? 'warning' : 'success'} />
        <StatTile label="Average health" value={`${avgHealth}%`} hint="Across the fleet" icon={<HeartPulse className="h-4 w-4" aria-hidden="true" />} tone={avgHealth >= 80 ? 'success' : 'warning'} />
      </section>

      <ViewTabs<AssetView>
        value={view}
        onChange={setView}
        options={[
          { value: 'overview', label: 'Overview' },
          { value: 'registry', label: 'Asset registry', count: ASSETS.length },
          { value: 'maintenance', label: 'Maintenance', count: schedule.length },
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Condition" title="Asset status distribution" description="Where the fleet stands today." className="xl:col-span-4">
            <DonutChart data={conditionMix} centerValue={String(ASSETS.length)} centerLabel="Assets" currency={false} height={180} />
          </ChartCard>
          <Panel title="Lowest health scores" description="Assets that need attention first." className="xl:col-span-4">
            <HBarList items={latestHealth} />
          </Panel>
          <Panel title="Value by category" description="Registry value at acquisition cost." className="xl:col-span-4">
            <HBarList items={categoryValue} />
          </Panel>

          <Panel
            title="Upcoming maintenance"
            description="Scheduled and in-progress service visits."
            className="xl:col-span-7"
            actions={
              <Button size="sm" variant="secondary" onClick={() => setView('maintenance')}>
                Full schedule
              </Button>
            }
          >
            <ul className="divide-y divide-line">
              {schedule.slice(0, 4).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-warning">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{item.asset}</p>
                    <p className="truncate text-[11px] text-muted">
                      {item.type} · {item.technician} · {formatDate(item.scheduled)}
                    </p>
                  </div>
                  <StatusBadge status={item.status.toLowerCase()} />
                </li>
              ))}
            </ul>
          </Panel>

          {/* IoT readiness panel - no fabricated telemetry */}
          <section className="surface-card relative overflow-hidden xl:col-span-5">
            <div className="ink-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative bg-nav p-5 text-white sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" /> Equipment monitoring
                </p>
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-white/70">Integration ready</span>
              </div>
              <h3 className="mt-2.5 text-[18px] font-semibold tracking-[-0.03em]">Live telemetry, once connected.</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-nav-muted">
                No sensor feed is connected yet. Nexora will display real readings here when ThingsBoard streams over Socket.IO — nothing is simulated.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-2">
                {[
                  { icon: Cpu, label: 'Temperature', unit: '°C' },
                  { icon: Activity, label: 'Runtime', unit: 'hrs' },
                  { icon: HeartPulse, label: 'Energy use', unit: 'kWh' },
                  { icon: AlertTriangle, label: 'Alerts', unit: 'events' },
                ].map((metric) => {
                  const Icon = metric.icon;
                  return (
                    <div key={metric.label} className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-3">
                      <dt className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-nav-muted">
                        <Icon className="h-3 w-3" aria-hidden="true" /> {metric.label}
                      </dt>
                      <dd className="num mt-1.5 text-[18px] font-semibold text-white/35">— <span className="font-sans text-[10px] font-normal text-nav-muted">{metric.unit}</span></dd>
                    </div>
                  );
                })}
              </dl>
              <p className="mt-4 font-mono text-[9.5px] uppercase tracking-[0.1em] text-nav-muted">Awaiting stream · ThingsBoard + Socket.IO</p>
            </div>
          </section>
        </div>
      ) : null}

      {view === 'registry' ? (
        <div className="space-y-3">
          <DataTable<Asset>
            rows={statusFilter === 'all' ? ASSETS : ASSETS.filter((a) => a.status === statusFilter)}
            columns={assetColumns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.id} ${row.name} ${row.category} ${row.location} ${row.serial} ${row.assignedTo}`}
            placeholder="Search assets…"
            pageSize={6}
            onRowClick={setSelected}
            toolbar={
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | AssetStatus)} aria-label="Filter asset status" className="w-44">
                <option value="all">All statuses</option>
                {(['Operational', 'Maintenance due', 'In maintenance', 'Retired'] as const).map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            }
          />
          <p className="text-center text-[11.5px] text-muted">Click a row to open the asset passport.</p>
        </div>
      ) : null}

      {view === 'maintenance' ? (
        <div className="space-y-4">
          {requests.length > 0 ? (
            <section className="grid gap-4 lg:grid-cols-2">
              {requests.map((request) => (
                <article key={request.id} className="surface-card relative overflow-hidden p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] text-muted">{request.id} · {request.asset}</p>
                      <h3 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">{request.title}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={request.status.toLowerCase()} />
                      <Badge tone={request.priority === 'High' ? 'danger' : 'neutral'}>{request.priority} priority</Badge>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-2">{request.description}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                    <span className="text-[11.5px] text-muted">Requested by {request.requestedBy}</span>
                    {request.status === 'Pending' ? (
                      <Button size="sm" variant="primary" onClick={() => finishRequest(request.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Approve & schedule
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Added to schedule
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </section>
          ) : null}

          <Panel title="Maintenance schedule" description="Planned, active and completed service visits.">
            <DataTable
              rows={schedule}
              rowKey={(row) => row.id}
              searchKeys={(row) => `${row.id} ${row.asset} ${row.type} ${row.technician} ${row.notes}`}
              placeholder="Search schedule…"
              pageSize={6}
              columns={[
                { key: 'id', header: 'Visit', render: (row) => <span className="font-mono text-[11.5px] font-medium text-ink">{row.id}</span> },
                { key: 'asset', header: 'Asset', render: (row) => <div><p className="font-medium text-ink-2">{row.asset}</p><p className="text-[11px] text-muted">{row.notes}</p></div> },
                { key: 'type', header: 'Type', render: (row) => <Badge tone="neutral">{row.type}</Badge> },
                { key: 'scheduled', header: 'Date', sortValue: (row) => row.scheduled, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.scheduled)}</span> },
                { key: 'technician', header: 'Technician', render: (row) => <span className="text-[11.5px] text-muted">{row.technician}</span> },
                { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
              ]}
            />
          </Panel>
        </div>
      ) : null}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Asset'}
        eyebrow={selected ? `${selected.id} · ${selected.category}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                toast.success('Maintenance request created', { description: selected ? `Request for ${selected.name} sent to the maintenance queue.` : undefined });
                setSelected(null);
              }}
            >
              <Wrench className="h-4 w-4" aria-hidden="true" /> Request maintenance
            </Button>
          </>
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-4">
              <div>
                <p className="eyebrow">Health</p>
                <p className="num mt-1.5 text-[20px] font-semibold text-ink">{selected.health}%</p>
              </div>
              <div>
                <p className="eyebrow">Value</p>
                <p className="num mt-1.5 text-[20px] font-semibold text-ink">{formatCurrency(selected.value, { compact: true })}</p>
              </div>
              <div>
                <p className="eyebrow">Status</p>
                <StatusBadge status={selected.status.toLowerCase()} className="mt-1.5" />
              </div>
            </div>
            <div>
              <p className="eyebrow mb-2">Asset details</p>
              <dl>
                <InfoRow label="Asset ID">{selected.id}</InfoRow>
                <InfoRow label="Serial number"><span className="font-mono text-[11.5px]">{selected.serial}</span></InfoRow>
                <InfoRow label="Location">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-muted" aria-hidden="true" /> {selected.location}</span>
                </InfoRow>
                <InfoRow label="Assigned to">{selected.assignedTo}</InfoRow>
                <InfoRow label="Purchased">{formatDate(selected.purchased)}</InfoRow>
                <InfoRow label="Warranty until">{formatDate(selected.warrantyUntil)}</InfoRow>
                <InfoRow label="Next service">{selected.nextService === '—' ? '—' : formatDate(selected.nextService)}</InfoRow>
              </dl>
            </div>
            <div>
              <p className="eyebrow mb-2">Health score</p>
              <Progress value={selected.health} tone={HEALTH_COLOR(selected.health)} label={`${selected.name} health`} />
              <p className="mt-2 text-[11.5px] text-muted">
                {selected.health >= 85
                  ? 'Condition is strong. Keep the preventive schedule on track.'
                  : selected.health >= 65
                    ? 'Condition is declining. Plan a service visit soon.'
                    : 'Condition is poor. Prioritise inspection or replacement.'}
              </p>
            </div>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Register asset"
        description="Add a physical asset to the registry. Warranty and service dates can be added after creation."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="asset-form">
              Register
            </Button>
          </>
        }
      >
        <form id="asset-form" onSubmit={createAsset} className="grid gap-4 sm:grid-cols-2">
          <Field label="Asset name" htmlFor="ast-name" required className="sm:col-span-2">
            <Input id="ast-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Laser Cutter LC-03" required />
          </Field>
          <Field label="Category" htmlFor="ast-cat">
            <Select id="ast-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['Production equipment', 'Material handling', 'Quality instruments', 'Facilities'].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Location" htmlFor="ast-loc">
            <Select id="ast-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
              {['Portland Plant', 'Austin Hub'].map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Assigned to" htmlFor="ast-assignee">
            <Input id="ast-assignee" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Priya Nair" />
          </Field>
          <Field label="Serial number" htmlFor="ast-serial">
            <Input id="ast-serial" value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} placeholder="LC03-0091" />
          </Field>
          <Field label="Acquisition value (USD)" htmlFor="ast-value" className="sm:col-span-2">
            <Input id="ast-value" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
