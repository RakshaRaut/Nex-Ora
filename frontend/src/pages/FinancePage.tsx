import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CircleDollarSign,
  Download,
  Landmark,
  Plus,
  ReceiptText,
  Scale,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { INVOICES, KPIS, MONTHLY } from '@/data/demo';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { listTrialBalance } from '@/lib/erp-api';
import { EXPENSES, JOURNAL_ENTRIES, TRIAL_BALANCE, type Expense, type ExpenseStatus } from '@/data/modules';
import type { Invoice } from '@/types';
import { PageHeader, ChartCard } from '@/components/common';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import { Badge, Button, Field, Input, Modal, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { DonutChart, Panel, TrendAreaChart } from '@/components/ui/charts';

type FinanceView = 'overview' | 'invoices' | 'expenses' | 'income' | 'ledger';

const EXPENSE_TONE: Record<ExpenseStatus, 'warning' | 'info' | 'success' | 'danger'> = {
  Pending: 'warning',
  Approved: 'info',
  Paid: 'success',
  Rejected: 'danger',
};

const ACCOUNT_TYPE_COLOR: Record<string, string> = {
  Asset: '#4f46e5',
  Liability: '#f2b866',
  Equity: '#67c7b1',
  Revenue: '#c9f26b',
  Expense: '#f28b6b',
};

const CHART_COLORS = ['#4f46e5', '#7c83f5', '#c9f26b', '#f2b866', '#67c7b1', '#f28b6b', '#94a3b8'];

export function FinancePage() {
  const [viewParam, setView] = useQueryParam('view', USE_DEMO_ERP_DATA ? 'overview' : 'ledger');
  const allowedViews: FinanceView[] = USE_DEMO_ERP_DATA ? ['overview', 'invoices', 'expenses', 'income', 'ledger'] : ['ledger'];
  const view = (allowedViews.includes(viewParam as FinanceView) ? viewParam : USE_DEMO_ERP_DATA ? 'overview' : 'ledger') as FinanceView;

  const [invoices, setInvoices] = useState<Invoice[]>(USE_DEMO_ERP_DATA ? INVOICES : []);
  const [expenses, setExpenses] = useState<Expense[]>(USE_DEMO_ERP_DATA ? EXPENSES : []);
  const [trialBalance, setTrialBalance] = useState(USE_DEMO_ERP_DATA ? TRIAL_BALANCE : []);
  const [expenseFilter, setExpenseFilter] = useState<'all' | ExpenseStatus>('all');
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [form, setForm] = useState({
    description: '',
    category: 'Maintenance',
    department: 'Production',
    amount: '1200',
    date: '2026-12-18',
  });

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void listTrialBalance()
      .then(setTrialBalance)
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const revenueKpi = KPIS.find((k) => k.id === 'revenue');
  const expensesKpi = KPIS.find((k) => k.id === 'expenses');
  const profitKpi = KPIS.find((k) => k.id === 'profit');

  const totalIncome = revenueKpi?.value ?? 0;
  const totalExpenses = expensesKpi?.value ?? 0;
  const netProfit = profitKpi?.value ?? 0;
  const receivable = invoices.reduce((sum, i) => sum + i.balance, 0);
  const payable = 146200;
  const cash = trialBalance.find((a) => a.code === '1000')?.debit ?? 0;

  const trialTotals = useMemo(() => {
    const debit = trialBalance.reduce((sum, a) => sum + a.debit, 0);
    const credit = trialBalance.reduce((sum, a) => sum + a.credit, 0);
    return { debit, credit, balanced: debit === credit };
  }, [trialBalance]);

  const plSeries = useMemo(
    () => MONTHLY.slice(-6).map((m) => ({ month: m.month, revenue: m.revenue * 10.4, expenses: m.expenses * 10.2, profit: m.profit * 10.6 })),
    [],
  );

  const expenseMix = useMemo(() => {
    const map = new Map<string, number>();
    for (const expense of expenses) {
      if (expense.status === 'Rejected') continue;
      map.set(expense.category, (map.get(expense.category) ?? 0) + expense.amount);
    }
    return [...map.entries()]
      .map(([name, value], index) => ({ name, value, color: CHART_COLORS[index % CHART_COLORS.length] }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const approvedExpenseTotal = expenses.filter((e) => e.status !== 'Rejected').reduce((sum, e) => sum + e.amount, 0);

  const decideExpense = (expense: Expense, status: ExpenseStatus) => {
    setExpenses((prev) => prev.map((e) => (e.id === expense.id ? { ...e, status } : e)));
    toast.success(status === 'Approved' ? 'Expense approved' : 'Expense rejected', { description: `${expense.id} · ${expense.description}` });
  };

  const markPaid = (expense: Expense) => {
    setExpenses((prev) => prev.map((e) => (e.id === expense.id ? { ...e, status: 'Paid' } : e)));
    toast.success(`${expense.id} marked as paid`, { description: `${formatCurrency(expense.amount)} to ${expense.category}.` });
  };

  const createExpense = (event: FormEvent) => {
    event.preventDefault();
    if (!form.description.trim()) {
      toast.error('Add a short description');
      return;
    }
    const created: Expense = {
      id: `EXP-${3313 + expenses.length - EXPENSES.length}`,
      description: form.description.trim(),
      category: form.category,
      department: form.department,
      submittedBy: 'Aanya Kapoor',
      date: form.date,
      amount: Math.max(0, Number(form.amount) || 0),
      status: 'Pending',
    };
    setExpenses((prev) => [created, ...prev]);
    setExpenseOpen(false);
    setForm({ ...form, description: '', amount: '1200' });
    toast.success('Expense submitted', { description: `${created.id} is waiting for approval.` });
  };

  const markInvoicePaid = (invoice: Invoice) => {
    setInvoices((prev) => prev.map((i) => (i.id === invoice.id ? { ...i, balance: 0, status: 'Paid' } : i)));
    toast.success(`${invoice.id} settled`, { description: `${formatCurrency(invoice.balance)} received from ${invoice.customer}.` });
  };

  const exportExpenses = () => {
    downloadCsv(
      'nexora-expenses',
      ['ID', 'Description', 'Category', 'Department', 'Submitted by', 'Date', 'Amount', 'Status'],
      expenses.map((e) => [e.id, e.description, e.category, e.department, e.submittedBy, e.date, e.amount, e.status]),
    );
    toast.success('Expenses exported to CSV');
  };

  const exportLedger = () => {
    downloadCsv(
      'nexora-trial-balance',
      ['Code', 'Account', 'Type', 'Debit', 'Credit'],
      trialBalance.map((a) => [a.code, a.name, a.type, a.debit, a.credit]),
    );
    toast.success('Trial balance exported to CSV');
  };

  const invoiceColumns: Column<Invoice>[] = [
    {
      key: 'id',
      header: 'Invoice',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">Issued {formatDate(row.issued)}</p>
        </div>
      ),
    },
    { key: 'customer', header: 'Customer', sortValue: (row) => row.customer, render: (row) => <span className="font-medium text-ink-2">{row.customer}</span> },
    { key: 'due', header: 'Due', sortValue: (row) => row.due, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.due)}</span> },
    { key: 'amount', header: 'Amount', align: 'right', sortValue: (row) => row.amount, render: (row) => <span className="num text-ink-2">{formatCurrency(row.amount)}</span> },
    { key: 'balance', header: 'Outstanding', align: 'right', sortValue: (row) => row.balance, render: (row) => <span className={cn('num font-semibold', row.balance > 0 ? 'text-danger' : 'text-success')}>{formatCurrency(row.balance)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) =>
        row.balance > 0 ? (
          <button
            type="button"
            onClick={() => markInvoicePaid(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-success/30 hover:bg-success-bg hover:text-success"
          >
            <Check className="h-3 w-3" aria-hidden="true" /> Mark paid
          </button>
        ) : null,
    },
  ];

  const expenseColumns: Column<Expense>[] = [
    {
      key: 'id',
      header: 'Expense',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11px] font-medium text-muted">{row.id}</p>
          <p className="font-medium text-ink">{row.description}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', sortValue: (row) => row.category, render: (row) => <Badge tone="neutral">{row.category}</Badge> },
    { key: 'department', header: 'Department', render: (row) => <span className="text-[11.5px] text-muted">{row.department}</span> },
    { key: 'submittedBy', header: 'Submitted by', render: (row) => <span className="text-ink-2">{row.submittedBy}</span> },
    { key: 'date', header: 'Date', sortValue: (row) => row.date, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.date)}</span> },
    { key: 'amount', header: 'Amount', align: 'right', sortValue: (row) => row.amount, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.amount)}</span> },
    { key: 'status', header: 'Status', render: (row) => <Badge tone={EXPENSE_TONE[row.status]}>{row.status}</Badge> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.status === 'Pending' ? (
          <span className="inline-flex items-center gap-1">
            <button type="button" onClick={() => decideExpense(row, 'Approved')} className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-success transition-colors hover:border-success/30 hover:bg-success-bg">
              Approve
            </button>
            <button type="button" onClick={() => decideExpense(row, 'Rejected')} className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-danger transition-colors hover:border-danger/30 hover:bg-danger-bg">
              Reject
            </button>
          </span>
        ) : row.status === 'Approved' ? (
          <button type="button" onClick={() => markPaid(row)} className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent">
            Mark paid
          </button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Landmark className="h-3.5 w-3.5" aria-hidden="true" /> Finance · Accounting & cash
          </>
        }
        title="Numbers you can trust at a glance."
        description={USE_DEMO_ERP_DATA ? 'Income, expenses, receivables and the general ledger, with approvals that leave an audit trail.' : 'Review and export the trial balance currently exposed by the finance API.'}
        actions={
          <>
            <Button variant="secondary" onClick={view === 'ledger' ? exportLedger : exportExpenses}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            {USE_DEMO_ERP_DATA ? <Button variant="primary" onClick={() => setExpenseOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New expense
            </Button> : null}
          </>
        }
      />

      {USE_DEMO_ERP_DATA ? <section aria-label="Finance metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
        <StatTile label="Total income" value={formatCurrency(totalIncome, { compact: true })} hint="Year to date" icon={<ArrowDownLeft className="h-4 w-4" aria-hidden="true" />} tone="success" />
        <StatTile label="Total expenses" value={formatCurrency(totalExpenses, { compact: true })} hint="Within budget" icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />} tone="warning" />
        <StatTile label="Net profit" value={formatCurrency(netProfit, { compact: true })} hint="38.9% margin" icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Receivables" value={formatCurrency(receivable, { compact: true })} hint={`${invoices.filter((i) => i.balance > 0).length} open invoices`} icon={<ReceiptText className="h-4 w-4" aria-hidden="true" />} tone="info" />
        <StatTile label="Payables" value={formatCurrency(payable, { compact: true })} hint="Supplier obligations" icon={<Scale className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Cash position" value={formatCurrency(cash, { compact: true })} hint="Cash & equivalents" icon={<Wallet className="h-4 w-4" aria-hidden="true" />} tone="neutral" />
      </section> : <ApiDataNotice>Live API data: chart-of-accounts trial-balance values are read from PostgreSQL. Invoice, expense, income-history, and journal-entry APIs are not currently available.</ApiDataNotice>}

      <ViewTabs<FinanceView>
        value={view}
        onChange={setView}
        options={[
          ...(USE_DEMO_ERP_DATA ? [
            { value: 'overview' as const, label: 'Overview' },
            { value: 'invoices' as const, label: 'Invoices', count: invoices.length },
            { value: 'expenses' as const, label: 'Expenses', count: expenses.length },
            { value: 'income' as const, label: 'Income' },
          ] : []),
          { value: 'ledger', label: 'Ledger', count: USE_DEMO_ERP_DATA ? JOURNAL_ENTRIES.length : trialBalance.length },
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Profit & loss" title="Income, expenses and profit" description="Trailing six months, in USD." className="xl:col-span-8">
            <TrendAreaChart
              data={plSeries}
              xKey="month"
              series={[
                { key: 'revenue', label: 'Income', color: '#4f46e5' },
                { key: 'expenses', label: 'Expenses', color: '#f2b866' },
                { key: 'profit', label: 'Net profit', color: '#c9f26b' },
              ]}
              height={290}
            />
          </ChartCard>
          <ChartCard eyebrow="Spend" title="Expense mix" description="Approved & paid by category." className="xl:col-span-4">
            <DonutChart data={expenseMix} centerValue={formatCurrency(approvedExpenseTotal, { compact: true })} centerLabel="Tracked" height={180} />
          </ChartCard>
          <Panel title="Accounts receivable aging" description="Open customer balances by age." className="xl:col-span-6">
            <DataTable<Invoice>
              rows={invoices.filter((i) => i.balance > 0)}
              rowKey={(row) => row.id}
              pageSize={4}
              columns={[
                { key: 'id', header: 'Invoice', render: (row) => <span className="font-mono text-[11.5px] font-medium text-ink">{row.id}</span> },
                { key: 'customer', header: 'Customer', render: (row) => row.customer },
                { key: 'due', header: 'Due', render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.due)}</span> },
                { key: 'balance', header: 'Balance', align: 'right', render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.balance)}</span> },
                { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
              ]}
            />
          </Panel>
          <Panel title="Books at a glance" description="Trial balance check." className="xl:col-span-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-2 p-4">
                <p className="eyebrow">Total debits</p>
                <p className="num mt-2 text-[22px] font-semibold text-ink">{formatCurrency(trialTotals.debit)}</p>
              </div>
              <div className="rounded-2xl bg-surface-2 p-4">
                <p className="eyebrow">Total credits</p>
                <p className="num mt-2 text-[22px] font-semibold text-ink">{formatCurrency(trialTotals.credit)}</p>
              </div>
            </div>
            <div className={cn('mt-3 flex items-center gap-2 rounded-2xl px-4 py-3 text-[12.5px] font-medium', trialTotals.balanced ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger')}>
              {trialTotals.balanced ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
              {trialTotals.balanced ? 'Trial balance is in balance' : 'Trial balance is out of balance'}
            </div>
            <div className="mt-4 space-y-2">
              {(['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'] as const).map((type) => {
                const accounts = trialBalance.filter((a) => a.type === type);
                const total = accounts.reduce((sum, a) => sum + a.debit + a.credit, 0);
                return (
                  <div key={type} className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="flex items-center gap-2 text-ink-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ACCOUNT_TYPE_COLOR[type] }} aria-hidden="true" />
                      {type}s <span className="text-muted">· {accounts.length} accounts</span>
                    </span>
                    <span className="num font-medium text-ink">{formatCurrency(total)}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      ) : null}

      {view === 'invoices' ? (
        <DataTable<Invoice>
          rows={invoices}
          columns={invoiceColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.customer} ${row.status}`}
          placeholder="Search invoices…"
          pageSize={7}
        />
      ) : null}

      {view === 'expenses' ? (
        <DataTable<Expense>
          rows={expenseFilter === 'all' ? expenses : expenses.filter((e) => e.status === expenseFilter)}
          columns={expenseColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.description} ${row.category} ${row.submittedBy}`}
          placeholder="Search expenses…"
          pageSize={6}
          toolbar={
            <Select value={expenseFilter} onChange={(e) => setExpenseFilter(e.target.value as 'all' | ExpenseStatus)} aria-label="Filter expense status" className="w-36">
              <option value="all">All statuses</option>
              {(['Pending', 'Approved', 'Paid', 'Rejected'] as const).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      {view === 'income' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Income" title="Revenue by month" description="Booked revenue by month." className="xl:col-span-8">
            <TrendAreaChart
              data={MONTHLY.map((m) => ({ month: m.month, revenue: m.revenue * 10.4 }))}
              xKey="month"
              series={[{ key: 'revenue', label: 'Revenue', color: '#4f46e5' }]}
              height={270}
            />
          </ChartCard>
          <Panel title="Income streams" description="Revenue accounts from the ledger." className="xl:col-span-4">
            <ul className="space-y-3">
              {trialBalance.filter((a) => a.type === 'Revenue').map((account) => (
                <li key={account.code} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                  <p className="font-mono text-[10px] text-muted">{account.code}</p>
                  <p className="mt-1 text-[13px] font-semibold text-ink">{account.name}</p>
                  <p className="num mt-2 text-[22px] font-semibold text-ink">{formatCurrency(account.credit)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-nav px-4 py-3.5 text-white">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-lime">Total income</span>
              <span className="num text-[16px] font-semibold">{formatCurrency(totalIncome)}</span>
            </div>
          </Panel>
          <Panel title="Income ledger" description="Posted revenue entries." className="xl:col-span-12">
            <DataTable
              rows={JOURNAL_ENTRIES}
              rowKey={(row) => row.id}
              pageSize={6}
              columns={[
                { key: 'id', header: 'Entry', render: (row) => <span className="font-mono text-[11.5px] font-medium text-ink">{row.id}</span> },
                { key: 'date', header: 'Date', render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.date)}</span> },
                { key: 'reference', header: 'Reference', render: (row) => <span className="font-mono text-[11px] text-muted">{row.reference}</span> },
                { key: 'narration', header: 'Narration', render: (row) => <span className="text-ink-2">{row.narration}</span> },
                { key: 'credit', header: 'Credit account', render: (row) => <span className="text-[11.5px] text-muted">{row.creditAccount}</span> },
                { key: 'amount', header: 'Amount', align: 'right', render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.amount)}</span> },
                { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
              ]}
            />
          </Panel>
        </div>
      ) : null}

      {view === 'ledger' ? (
        <div className="space-y-4">
          <Panel title="Trial balance" description="Every account with debit and credit totals." actions={<Button size="sm" variant="secondary" onClick={exportLedger}><Download className="h-3.5 w-3.5" aria-hidden="true" /> Export</Button>}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-line text-left font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">
                    <th className="px-2 py-2.5 font-medium">Code</th>
                    <th className="px-2 py-2.5 font-medium">Account</th>
                    <th className="px-2 py-2.5 font-medium">Type</th>
                    <th className="px-2 py-2.5 text-right font-medium">Debit</th>
                    <th className="px-2 py-2.5 text-right font-medium">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {trialBalance.map((account) => (
                    <tr key={account.code} className="border-b border-line/70 last:border-0 hover:bg-surface-2/50">
                      <td className="px-2 py-3 font-mono text-[11px] text-muted">{account.code}</td>
                      <td className="px-2 py-3 font-medium text-ink-2">{account.name}</td>
                      <td className="px-2 py-3">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ACCOUNT_TYPE_COLOR[account.type] }} aria-hidden="true" />
                          {account.type}
                        </span>
                      </td>
                      <td className="num px-2 py-3 text-right text-ink-2">{account.debit ? formatNumber(account.debit) : '—'}</td>
                      <td className="num px-2 py-3 text-right text-ink-2">{account.credit ? formatNumber(account.credit) : '—'}</td>
                    </tr>
                  ))}
                  <tr className="bg-surface-2 font-semibold">
                    <td className="px-2 py-3" colSpan={3}>
                      Total
                    </td>
                    <td className="num px-2 py-3 text-right text-ink">{formatCurrency(trialTotals.debit)}</td>
                    <td className="num px-2 py-3 text-right text-ink">{formatCurrency(trialTotals.credit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="Journal entries"
            description="Double-entry postings in date order."
            actions={
              <Badge tone={trialTotals.balanced ? 'success' : 'danger'}>
                {trialTotals.balanced ? <Check className="h-3 w-3" aria-hidden="true" /> : <X className="h-3 w-3" aria-hidden="true" />}
                {trialTotals.balanced ? 'Balanced' : 'Review'}
              </Badge>
            }
          >
            <DataTable
              rows={JOURNAL_ENTRIES}
              rowKey={(row) => row.id}
              searchKeys={(row) => `${row.id} ${row.reference} ${row.narration} ${row.debitAccount} ${row.creditAccount}`}
              placeholder="Search journal entries…"
              pageSize={6}
              columns={[
                {
                  key: 'id',
                  header: 'Entry',
                  render: (row) => (
                    <div>
                      <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
                      <p className="font-mono text-[10px] text-muted">{formatDate(row.date)} · {row.reference}</p>
                    </div>
                  ),
                },
                { key: 'narration', header: 'Narration', render: (row) => <span className="font-medium text-ink-2">{row.narration}</span> },
                {
                  key: 'accounts',
                  header: 'Debit / Credit',
                  render: (row) => (
                    <div className="text-[11.5px]">
                      <p className="text-ink-2"><span className="font-mono text-[10px] text-success">Dr</span> {row.debitAccount}</p>
                      <p className="text-muted"><span className="font-mono text-[10px] text-accent">Cr</span> {row.creditAccount}</p>
                    </div>
                  ),
                },
                { key: 'amount', header: 'Amount', align: 'right', sortValue: (row) => row.amount, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.amount)}</span> },
                { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
              ]}
            />
          </Panel>
        </div>
      ) : null}

      <Modal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        title="New expense"
        description="Expenses go through approval before they post to the ledger."
        footer={
          <>
            <Button variant="secondary" onClick={() => setExpenseOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="expense-form">
              Submit expense
            </Button>
          </>
        }
      >
        <form id="expense-form" onSubmit={createExpense} className="grid gap-4 sm:grid-cols-2">
          <Field label="Description" htmlFor="exp-desc" required className="sm:col-span-2">
            <Input id="exp-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Warehouse rack repair" required />
          </Field>
          <Field label="Category" htmlFor="exp-cat">
            <Select id="exp-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['Maintenance', 'Freight & logistics', 'Direct materials', 'Software & facilities', 'Subcontracting', 'Marketing', 'Payroll'].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Department" htmlFor="exp-dept">
            <Select id="exp-dept" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              {['Production', 'Operations', 'Sales', 'Finance'].map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount (USD)" htmlFor="exp-amount">
            <Input id="exp-amount" type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label="Expense date" htmlFor="exp-date">
            <Input id="exp-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Notes" htmlFor="exp-notes" className="sm:col-span-2">
            <Textarea id="exp-notes" placeholder="Attach receipts in the full workflow once the backend is connected." />
          </Field>
        </form>
      </Modal>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-muted">
        <CircleDollarSign className="h-3.5 w-3.5" aria-hidden="true" /> Amounts shown in USD · organization currency settings apply in production
      </p>
    </div>
  );
}
