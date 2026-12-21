import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Download,
  Handshake,
  Mail,
  Phone,
  Plus,
  Target,
  TrendingUp,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { ACTIVITIES, CUSTOMERS as DEMO_CUSTOMERS, LEADS } from '@/data/demo';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { convertLead as convertLeadApi, createLead as createLeadApi, listCustomers, listLeads } from '@/lib/erp-api';
import type { Customer, Lead, LeadStage } from '@/types';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import { PageHeader } from '@/components/common';
import { Avatar, Badge, Button, Field, Input, Modal, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';

type CRMView = 'pipeline' | 'leads' | 'contacts' | 'companies' | 'activities';

const STAGES: { stage: LeadStage; color: string; dot: string }[] = [
  { stage: 'New', color: 'from-sky-500/15', dot: 'bg-sky-500' },
  { stage: 'Qualified', color: 'from-indigo-500/15', dot: 'bg-indigo-500' },
  { stage: 'Proposal', color: 'from-violet-500/15', dot: 'bg-violet-500' },
  { stage: 'Negotiation', color: 'from-amber-500/15', dot: 'bg-amber-500' },
  { stage: 'Won', color: 'from-emerald-500/15', dot: 'bg-emerald-500' },
  { stage: 'Lost', color: 'from-slate-500/15', dot: 'bg-slate-400' },
];

const STAGE_ORDER: LeadStage[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const PROBABILITY: Record<LeadStage, number> = { New: 20, Qualified: 35, Proposal: 55, Negotiation: 72, Won: 100, Lost: 0 };

export function CRMPage() {
  const [viewParam, setView] = useQueryParam('view', 'pipeline');
  const allowedViews: CRMView[] = USE_DEMO_ERP_DATA
    ? ['pipeline', 'leads', 'contacts', 'companies', 'activities']
    : ['pipeline', 'leads', 'contacts', 'companies'];
  const view = (allowedViews.includes(viewParam as CRMView) ? viewParam : 'pipeline') as CRMView;

  const [leads, setLeads] = useState<Lead[]>(USE_DEMO_ERP_DATA ? LEADS : []);
  const [customers, setCustomers] = useState<Customer[]>(USE_DEMO_ERP_DATA ? DEMO_CUSTOMERS : []);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<LeadStage | null>(null);
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '', source: 'Inbound', value: '25000', owner: 'Sofia Ramirez', stage: 'New' as LeadStage });

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void Promise.all([listLeads(), listCustomers()])
      .then(([apiLeads, apiCustomers]) => {
        setLeads(apiLeads);
        setCustomers(apiCustomers);
      })
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const openLeads = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
  const pipelineValue = openLeads.reduce((sum, l) => sum + l.value, 0);
  const weighted = openLeads.reduce((sum, l) => sum + (l.value * l.probability) / 100, 0);
  const wonValue = leads.filter((l) => l.stage === 'Won').reduce((sum, l) => sum + l.value, 0);
  const closed = leads.filter((l) => l.stage === 'Won' || l.stage === 'Lost');
  const winRate = closed.length ? (closed.filter((l) => l.stage === 'Won').length / closed.length) * 100 : 0;

  const moveLead = (id: string, stage: LeadStage) => {
    if (!USE_DEMO_ERP_DATA) return;
    if (stage === 'Lost') return;
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === id ? { ...lead, stage, probability: PROBABILITY[stage] } : lead,
      ),
    );
    const lead = leads.find((l) => l.id === id);
    if (lead && lead.stage !== stage) {
      toast.success(`${lead.company} moved to ${stage}`, { description: `${lead.name} · ${formatCurrency(lead.value)}` });
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>, stage: LeadStage) => {
    event.preventDefault();
    if (dragging) moveLead(dragging, stage);
    setDragging(null);
    setDragOver(null);
  };

  const submitLead = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.company.trim()) {
      toast.error('Name and company are required');
      return;
    }
    if (!USE_DEMO_ERP_DATA) {
      try {
        const newLead = await createLeadApi({
          name: form.name.trim(),
          company: form.company.trim(),
          email: form.email.trim() || undefined,
          value: String(Math.max(0, Number(form.value) || 0)),
          stage: form.stage,
        });
        setLeads((prev) => [newLead, ...prev]);
        setAddOpen(false);
        setForm({ name: '', company: '', email: '', phone: '', source: 'Inbound', value: '25000', owner: 'Sofia Ramirez', stage: 'New' });
        toast.success('Lead created', { description: `${newLead.company} added to the pipeline.` });
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }

    const newLead: Lead = {
      id: `LD-${320 + leads.length}`,
      name: form.name.trim(),
      company: form.company.trim(),
      email: form.email.trim() || `${form.name.toLowerCase().replace(/\s+/g, '.')}@example.demo`,
      phone: form.phone.trim() || '—',
      source: form.source,
      owner: form.owner,
      stage: form.stage,
      value: Math.max(0, Number(form.value) || 0),
      probability: PROBABILITY[form.stage],
      closeDate: '2027-01-30',
      accent: '#4f46e5',
    };
    setLeads((prev) => [newLead, ...prev]);
    setAddOpen(false);
    setForm({ name: '', company: '', email: '', phone: '', source: 'Inbound', value: '25000', owner: 'Sofia Ramirez', stage: 'New' });
    toast.success('Lead created', { description: `${newLead.company} added to the pipeline.` });
  };

  const convertLead = async (lead: Lead) => {
    if (!USE_DEMO_ERP_DATA) {
      try {
        await convertLeadApi(lead.id);
        const [apiLeads, apiCustomers] = await Promise.all([listLeads(), listCustomers()]);
        setLeads(apiLeads);
        setCustomers(apiCustomers);
        toast.success(`${lead.company} converted`, { description: 'Customer record saved.' });
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, stage: 'Won', probability: 100 } : l)));
    toast.success(`${lead.company} converted`, { description: 'Marked as won and ready for a sales order.' });
  };

  const exportLeads = () => {
    downloadCsv(
      'nexora-crm-leads',
      ['ID', 'Name', 'Company', 'Email', 'Phone', 'Source', 'Owner', 'Stage', 'Value'],
      leads.map((l) => [l.id, l.name, l.company, l.email, l.phone, l.source, l.owner, l.stage, l.value]),
    );
    toast.success('Leads exported to CSV');
  };

  const filteredLeads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return leads.filter((l) => {
      const matchesStage = stageFilter === 'all' || l.stage === stageFilter;
      const matchesTerm = !term || `${l.name} ${l.company} ${l.email} ${l.owner}`.toLowerCase().includes(term);
      return matchesStage && matchesTerm;
    });
  }, [leads, search, stageFilter]);

  const companies = useMemo(() => {
    const map = new Map<string, { name: string; openValue: number; openDeals: number; customers: number; revenue: number; owner: string }>();
    for (const lead of leads) {
      const row = map.get(lead.company) ?? { name: lead.company, openValue: 0, openDeals: 0, customers: 0, revenue: 0, owner: lead.owner };
      if (lead.stage !== 'Won' && lead.stage !== 'Lost') {
        row.openValue += lead.value;
        row.openDeals += 1;
      }
      map.set(lead.company, row);
    }
    for (const customer of customers) {
      const row = map.get(customer.company) ?? { name: customer.company, openValue: 0, openDeals: 0, customers: 0, revenue: 0, owner: '—' };
      row.customers += 1;
      row.revenue += customer.revenue;
      map.set(customer.company, row);
    }
    return [...map.values()].sort((a, b) => b.revenue + b.openValue - (a.revenue + a.openValue));
  }, [leads, customers]);

  const leadColumns: Column<Lead>[] = [
    {
      key: 'name',
      header: 'Lead',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.name} size="xs" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="truncate text-[11px] text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'company', header: 'Company', sortValue: (row) => row.company, render: (row) => <span className="font-medium text-ink-2">{row.company}</span> },
    ...(USE_DEMO_ERP_DATA ? [
      { key: 'source' as const, header: 'Source', render: (row: Lead) => <Badge tone="neutral">{row.source}</Badge> },
      { key: 'owner' as const, header: 'Owner', sortValue: (row: Lead) => row.owner, render: (row: Lead) => row.owner },
    ] : []),
    { key: 'value', header: 'Value', align: 'right', sortValue: (row) => row.value, render: (row) => <span className="num font-medium text-ink">{formatCurrency(row.value)}</span> },
    { key: 'stage', header: 'Stage', render: (row) => <StatusBadge status={row.stage} /> },
    ...(USE_DEMO_ERP_DATA ? [{ key: 'close' as const, header: 'Close date', sortValue: (row: Lead) => row.closeDate, render: (row: Lead) => <span className="font-mono text-[11px] text-muted">{formatDate(row.closeDate)}</span> }] : []),
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.stage !== 'Won' && row.stage !== 'Lost' ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              convertLead(row);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-success/30 hover:bg-success-bg hover:text-success"
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Convert
          </button>
        ) : null,
    },
  ];

  const customerColumns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Contact',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.name} size="xs" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="truncate text-[11px] text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'company', header: 'Company', sortValue: (row) => row.company, render: (row) => <span className="font-medium text-ink-2">{row.company}</span> },
    { key: 'phone', header: 'Phone', render: (row) => <span className="font-mono text-[11.5px] text-muted">{row.phone}</span> },
    ...(USE_DEMO_ERP_DATA ? [
      { key: 'city' as const, header: 'City', render: (row: Customer) => row.city },
      { key: 'revenue' as const, header: 'Lifetime revenue', align: 'right' as const, sortValue: (row: Customer) => row.revenue, render: (row: Customer) => <span className="num font-medium text-ink">{formatCurrency(row.revenue)}</span> },
    ] : []),
    { key: 'since', header: 'Customer since', render: (row) => <span className="font-mono text-[11px] text-muted">{formatDate(row.since)}</span> },
    ...(USE_DEMO_ERP_DATA ? [{ key: 'health' as const, header: 'Health', render: (row: Customer) => <StatusBadge status={row.health} /> }] : []),
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Target className="h-3.5 w-3.5" aria-hidden="true" /> CRM · Pipeline & relationships
          </>
        }
        title="Pipeline that closes itself."
        description="Track every lead, contact and company. Drag opportunities across stages, convert wins, and keep the forecast honest."
        actions={
          <>
            <Button variant="secondary" onClick={exportLeads}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New lead
            </Button>
          </>
        }
      />

      <section aria-label="CRM metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Open pipeline" value={formatCurrency(pipelineValue)} hint={`${openLeads.length} active opportunities`} icon={<Target className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        {USE_DEMO_ERP_DATA ? <StatTile label="Weighted forecast" value={formatCurrency(weighted)} hint="Probability-adjusted" icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />} tone="lime" /> : null}
        <StatTile label={USE_DEMO_ERP_DATA ? 'Won this period' : 'Won opportunities'} value={formatCurrency(wonValue)} hint={`${leads.filter((l) => l.stage === 'Won').length} deals closed`} icon={<Handshake className="h-4 w-4" aria-hidden="true" />} tone="success" />
        <StatTile label="Win rate" value={`${winRate.toFixed(0)}%`} hint="Won vs. closed deals" icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />} tone="warning" />
      </section>

      <ViewTabs<CRMView>
        value={view}
        onChange={setView}
        options={[
          { value: 'pipeline', label: 'Pipeline', count: openLeads.length },
          { value: 'leads', label: 'Leads', count: leads.length },
          { value: 'contacts', label: 'Contacts', count: customers.length },
          { value: 'companies', label: 'Companies', count: companies.length },
          ...(USE_DEMO_ERP_DATA ? [{ value: 'activities' as const, label: 'Activities' }] : []),
        ]}
      />

      {!USE_DEMO_ERP_DATA ? <ApiDataNotice>Live API data: leads and customers are stored in PostgreSQL. Lead stage editing and activity history are not supported by the current API.</ApiDataNotice> : null}

      {view === 'pipeline' ? (
        <div className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3">
          {STAGES.map(({ stage, color, dot }) => {
            const items = leads.filter((l) => l.stage === stage);
            const total = items.reduce((sum, l) => sum + l.value, 0);
            return (
              <div
                key={stage}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(stage);
                }}
                onDragLeave={() => setDragOver((prev) => (prev === stage ? null : prev))}
                onDrop={(event) => onDrop(event, stage)}
                className={cn(
                  'flex w-[274px] shrink-0 snap-start flex-col rounded-[22px] border bg-surface-2/60 p-2.5 transition-colors',
                  dragOver === stage ? 'border-accent/50 bg-accent-soft/40' : 'border-line',
                  stage === 'Lost' && 'opacity-80',
                )}
              >
                <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1">
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                    <span className={cn('h-2 w-2 rounded-full', dot)} aria-hidden="true" />
                    {stage}
                    <span className="rounded-full bg-surface px-1.5 py-px font-mono text-[10px] font-medium text-muted ring-1 ring-line">{items.length}</span>
                  </span>
                  <span className="num font-mono text-[10.5px] text-muted">{formatCurrency(total, { compact: true })}</span>
                </div>
                <div className={cn('mb-2 h-px w-full bg-gradient-to-r to-transparent', color)} aria-hidden="true" />
                <div className="flex min-h-[120px] flex-col gap-2">
                  {items.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-line px-3 py-6 text-center text-[11.5px] text-muted">
                      {stage === 'Lost' ? 'No lost deals' : 'Drop a lead here'}
                    </div>
                  ) : (
                    items.map((lead) => (
                      <article
                        key={lead.id}
                        draggable={USE_DEMO_ERP_DATA && stage !== 'Lost'}
                        onDragStart={() => setDragging(lead.id)}
                        onDragEnd={() => {
                          setDragging(null);
                          setDragOver(null);
                        }}
                        className={cn(
                          'group cursor-grab rounded-2xl border border-line bg-surface p-3 shadow-[0_1px_2px_rgba(16,24,47,0.04)] transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card active:cursor-grabbing',
                          dragging === lead.id && 'rotate-1 opacity-60',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold text-ink">{lead.company}</p>
                            <p className="truncate text-[11px] text-muted">{lead.name}</p>
                          </div>
                          <span className="num shrink-0 text-[12px] font-semibold text-ink">{formatCurrency(lead.value, { compact: true })}</span>
                        </div>
                        {USE_DEMO_ERP_DATA ? <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <Avatar name={lead.owner} size="xs" className="h-5 w-5 text-[8px] ring-0" />
                            <span className="truncate text-[10.5px] text-muted">{lead.owner}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1 font-mono text-[9.5px] text-muted">
                            <CalendarDays className="h-3 w-3" aria-hidden="true" /> {formatDate(lead.closeDate, 'day')}
                          </span>
                        </div> : null}
                        {USE_DEMO_ERP_DATA && stage !== 'Won' && stage !== 'Lost' ? (
                          <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2">
                            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted">{lead.probability}% likely</span>
                            <button
                              type="button"
                              onClick={() => moveLead(lead.id, STAGE_ORDER[Math.min(STAGE_ORDER.indexOf(stage) + 1, 3)])}
                              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10.5px] font-medium text-accent transition-colors hover:bg-accent-soft"
                              aria-label={`Advance ${lead.company}`}
                            >
                              Advance <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        ) : null}
                      </article>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {view === 'pipeline' ? (
        <p className="mt-1 text-center text-[11.5px] text-muted">{USE_DEMO_ERP_DATA ? 'Drag cards between stages, or use Advance to move a lead forward.' : 'Lead stages are read-only until stage updates are supported by the API.'}</p>
      ) : null}

      {view === 'leads' ? (
        <div className="space-y-3">
          <DataTable<Lead>
            rows={filteredLeads}
            columns={leadColumns}
            rowKey={(row) => row.id}
            pageSize={8}
            emptyTitle="No leads match these filters"
            emptyDescription="Adjust the stage filter or search for another company."
            toolbar={
              <>
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search leads…"
                  aria-label="Search leads"
                  className="w-full sm:w-56"
                />
                <Select value={stageFilter} onChange={(event) => setStageFilter(event.target.value as 'all' | LeadStage)} aria-label="Filter by stage" className="w-36">
                  <option value="all">All stages</option>
                  {STAGE_ORDER.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </Select>
              </>
            }
          />
        </div>
      ) : null}

      {view === 'contacts' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {customers.slice(0, 3).map((customer) => (
              <article key={customer.id} className="surface-card p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={customer.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{customer.company}</p>
                    <p className="truncate text-[11.5px] text-muted">{customer.name}</p>
                  </div>
                  {USE_DEMO_ERP_DATA ? <StatusBadge status={customer.health} className="ml-auto" /> : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
                  <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" aria-hidden="true" /> {customer.email}</span>
                  <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" aria-hidden="true" /> {customer.phone}</span>
                </div>
              </article>
            ))}
          </div>
          <DataTable<Customer>
            rows={customers}
            columns={customerColumns}
            rowKey={(row) => row.id}
            searchKeys={(row) => `${row.name} ${row.company} ${row.email} ${row.city}`}
            placeholder="Search contacts, companies…"
            pageSize={6}
          />
        </div>
      ) : null}

      {view === 'companies' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {companies.map((company) => (
            <article key={company.name} className="surface-card group relative overflow-hidden p-5 transition-all hover:-translate-y-0.5 hover:border-line-strong">
              <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-accent/10 blur-2xl transition-opacity group-hover:opacity-100" aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nav text-lime">
                    <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{company.name}</p>
                    <p className="truncate text-[11.5px] text-muted">Owner · {company.owner}</p>
                  </div>
                </div>
              </div>
              <dl className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-3">
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Open deals</dt>
                  <dd className="num mt-1 text-[15px] font-semibold text-ink">{company.openDeals}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Pipeline</dt>
                  <dd className="num mt-1 text-[15px] font-semibold text-accent">{formatCurrency(company.openValue, { compact: true })}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">Revenue</dt>
                  <dd className="num mt-1 text-[15px] font-semibold text-ink">{USE_DEMO_ERP_DATA ? formatCurrency(company.revenue, { compact: true }) : '—'}</dd>
                </div>
              </dl>
              {company.customers > 0 ? (
                <p className="relative mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-success">
                  <UsersRound className="h-3.5 w-3.5" aria-hidden="true" /> Active customer
                </p>
              ) : (
                <p className="relative mt-3 text-[11.5px] text-muted">Prospect · no closed orders yet</p>
              )}
            </article>
          ))}
        </div>
      ) : null}

      {view === 'activities' && USE_DEMO_ERP_DATA ? (
        <section className="surface-card overflow-hidden">
          <ol className="divide-y divide-line">
            {ACTIVITIES.map((item) => (
              <li key={item.id} className="flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-surface-2/60">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] text-ink-2">
                    <span className="font-semibold text-ink">{item.actor}</span> {item.action} <span className="font-medium text-ink">{item.target}</span>
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">{item.time}</p>
                </div>
                <Badge tone={item.type === 'ai' ? 'accent' : 'neutral'}>{item.type}</Badge>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New lead"
        description={USE_DEMO_ERP_DATA ? 'Add an opportunity to the top of your pipeline.' : 'Add a lead with the fields supported by the CRM API.'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="lead-form">
              <UserPlus className="h-4 w-4" aria-hidden="true" /> Create lead
            </Button>
          </>
        }
      >
        <form id="lead-form" onSubmit={submitLead} className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact name" htmlFor="lead-name" required>
            <Input id="lead-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jordan Lee" required />
          </Field>
          <Field label="Company" htmlFor="lead-company" required>
            <Input id="lead-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Pacific Utilities" required />
          </Field>
          <Field label="Email" htmlFor="lead-email">
            <Input id="lead-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jordan@pacific.demo" />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Phone" htmlFor="lead-phone">
            <Input id="lead-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 0100" />
          </Field> : null}
          {USE_DEMO_ERP_DATA ? <Field label="Source" htmlFor="lead-source">
            <Select id="lead-source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {['Inbound', 'Outbound', 'Referral', 'Trade show', 'Partner'].map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </Select>
          </Field> : null}
          <Field label="Potential value (USD)" htmlFor="lead-value">
            <Input id="lead-value" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Assigned to" htmlFor="lead-owner">
            <Select id="lead-owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>
              {['Sofia Ramirez', 'Zara Hussain', 'Marcus Chen'].map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </Select>
          </Field> : null}
          <Field label="Stage" htmlFor="lead-stage">
            <Select id="lead-stage" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as LeadStage })}>
              {STAGE_ORDER.filter((s) => s !== 'Lost').map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
