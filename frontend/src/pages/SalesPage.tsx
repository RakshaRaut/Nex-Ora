import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CircleDollarSign,
  Download,
  FileText,
  Plus,
  Printer,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { createSalesOrder, listCustomers, listProducts, listSalesOrders, setSalesOrderStatus } from '@/lib/erp-api';
import { CUSTOMERS as DEMO_CUSTOMERS, INVOICES, PRODUCTS, REVENUE_SERIES, SALES_BY_CATEGORY, SALES_ORDERS } from '@/data/demo';
import { QUOTATIONS, type Quotation, type QuotationStatus } from '@/data/modules';
import type { Customer, Invoice, Product, SalesOrder, SalesStatus } from '@/types';
import { PageHeader, ChartCard } from '@/components/common';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import { Avatar, Badge, Button, Field, Input, Modal, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { DonutChart, HBarList, Panel, TrendAreaChart } from '@/components/ui/charts';

type SalesView = 'overview' | 'quotations' | 'orders' | 'invoices' | 'customers' | 'payments';

const ORDER_FLOW: SalesStatus[] = ['Draft', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Completed'];
const QUOTE_TONE: Record<QuotationStatus, 'neutral' | 'info' | 'success' | 'danger' | 'warning'> = {
  Draft: 'neutral',
  Sent: 'info',
  Accepted: 'success',
  Declined: 'danger',
  Expired: 'warning',
};

interface PaymentRow {
  id: string;
  customer: string;
  invoice: string;
  amount: number;
  method: string;
  date: string;
  status: 'Settled' | 'Pending';
}

export function SalesPage() {
  const [viewParam, setView] = useQueryParam('view', USE_DEMO_ERP_DATA ? 'overview' : 'orders');
  const allowedViews: SalesView[] = USE_DEMO_ERP_DATA ? ['overview', 'quotations', 'orders', 'invoices', 'customers', 'payments'] : ['orders', 'customers'];
  const view = (allowedViews.includes(viewParam as SalesView) ? viewParam : USE_DEMO_ERP_DATA ? 'overview' : 'orders') as SalesView;

  const [orders, setOrders] = useState<SalesOrder[]>(USE_DEMO_ERP_DATA ? SALES_ORDERS : []);
  const [customers, setCustomers] = useState<Customer[]>(USE_DEMO_ERP_DATA ? DEMO_CUSTOMERS : []);
  const [products, setProducts] = useState<Product[]>(USE_DEMO_ERP_DATA ? PRODUCTS : []);
  const [quotes, setQuotes] = useState<Quotation[]>(USE_DEMO_ERP_DATA ? QUOTATIONS : []);
  const [invoices, setInvoices] = useState<Invoice[]>(USE_DEMO_ERP_DATA ? INVOICES : []);
  const [statusFilter, setStatusFilter] = useState<'all' | SalesStatus>('all');
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [quoteForm, setQuoteForm] = useState({
    company: DEMO_CUSTOMERS[0].company,
    customer: DEMO_CUSTOMERS[0].name,
    product: PRODUCTS[0].sku,
    quantity: '10',
    discount: '5',
    validUntil: '2027-01-17',
  });
  const [orderForm, setOrderForm] = useState({
    company: DEMO_CUSTOMERS[0].company,
    customer: DEMO_CUSTOMERS[0].name,
    product: PRODUCTS[0].sku,
    quantity: '5',
    discount: '0',
    delivery: '2026-12-28',
  });

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void Promise.all([listSalesOrders(), listCustomers(), listProducts()])
      .then(([apiOrders, apiCustomers, apiProducts]) => {
        setOrders(apiOrders);
        setCustomers(apiCustomers);
        setProducts(apiProducts);
        setOrderForm((current) => ({
          ...current,
          company: apiCustomers[0]?.company ?? '',
          customer: apiCustomers[0]?.name ?? '',
          product: apiProducts[0]?.sku ?? '',
        }));
      })
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const revenue = orders.filter((o) => o.status !== 'Draft').reduce((sum, o) => sum + o.total, 0);
  const openInvoices = invoices.filter((i) => i.balance > 0);
  const outstanding = openInvoices.reduce((sum, i) => sum + i.balance, 0);
  const avgOrder = orders.length ? orders.reduce((sum, o) => sum + o.total, 0) / orders.length : 0;
  const acceptedQuotes = quotes.filter((q) => q.status === 'Accepted').length;

  const payments = useMemo<PaymentRow[]>(() => {
    const rows: PaymentRow[] = invoices
      .filter((i) => i.amount - i.balance > 0)
      .map((i, index) => ({
        id: `PAY-${7730 + index}`,
        customer: i.customer,
        invoice: i.id,
        amount: i.amount - i.balance,
        method: index % 2 === 0 ? 'Bank transfer' : 'ACH debit',
        date: i.issued,
        status: 'Settled',
      }));
    return rows;
  }, [invoices]);

  const salesPulse = useMemo(
    () => REVENUE_SERIES.slice(-6).map((row) => ({ month: row.month, revenue: row.revenue, profit: row.profit })),
    [],
  );

  const nextOrderStatus = (status: SalesStatus) => {
    const index = ORDER_FLOW.indexOf(status);
    return index < 0 ? status : ORDER_FLOW[Math.min(index + 1, ORDER_FLOW.length - 1)];
  };

  const advanceOrder = async (order: SalesOrder) => {
    const next = nextOrderStatus(order.status);
    if (next === order.status) return;
    if (!USE_DEMO_ERP_DATA) {
      if (!order.apiId) {
        toast.error(`Could not update ${order.id}: missing API order ID.`);
        return;
      }
      try {
        const updated = await setSalesOrderStatus(order.apiId, next.toUpperCase().replace(' ', '_'));
        setOrders((prev) => prev.map((item) => (item.apiId === updated.apiId ? updated : item)));
        toast.success(`${order.id} → ${updated.status}`, { description: `${order.company} · ${formatCurrency(order.total)}` });
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    toast.success(`${order.id} → ${next}`, { description: `${order.company} · ${formatCurrency(order.total)}` });
  };

  const convertQuote = (quote: Quotation) => {
    const created: SalesOrder = {
      id: `SO-${10483 + orders.length - SALES_ORDERS.length}`,
      customer: quote.customer,
      company: quote.company,
      date: '2026-12-18',
      delivery: '2027-01-04',
      items: quote.items,
      total: quote.total,
      status: 'Confirmed',
      owner: quote.owner,
      paid: false,
    };
    setOrders((prev) => [created, ...prev]);
    setQuotes((prev) => prev.map((q) => (q.id === quote.id ? { ...q, status: 'Accepted' } : q)));
    toast.success(`Quotation ${quote.id} converted`, { description: `Sales order ${created.id} created for ${quote.company}.` });
  };

  const submitQuote = (event: FormEvent) => {
    event.preventDefault();
    const product = PRODUCTS.find((p) => p.sku === quoteForm.product) ?? PRODUCTS[0];
    const quantity = Math.max(1, Number(quoteForm.quantity) || 1);
    const discount = Math.min(100, Math.max(0, Number(quoteForm.discount) || 0));
    const total = Math.round(product.sellingPrice * quantity * (1 - discount / 100) * 1.08);
    const created: Quotation = {
      id: `QT-${1046 + quotes.length - QUOTATIONS.length}`,
      company: quoteForm.company,
      customer: quoteForm.customer,
      date: '2026-12-18',
      validUntil: quoteForm.validUntil,
      items: quantity,
      total,
      status: 'Draft',
      owner: 'Aanya Kapoor',
    };
    setQuotes((prev) => [created, ...prev]);
    setQuoteOpen(false);
    toast.success('Quotation drafted', { description: `${created.id} · ${formatCurrency(total)} for ${created.company}.` });
  };

  const submitOrder = async (event: FormEvent) => {
    event.preventDefault();
    const product = products.find((p) => p.sku === orderForm.product);
    const customer = customers.find((c) => c.company === orderForm.company);
    const quantity = Math.max(1, Number(orderForm.quantity) || 1);
    const discount = Math.min(100, Math.max(0, Number(orderForm.discount) || 0));
    if (!product || !customer) {
      toast.error('Select an available customer and product before creating the order.');
      return;
    }
    if (!USE_DEMO_ERP_DATA) {
      try {
        const created = await createSalesOrder({
          customerId: customer.id,
          productId: product.id,
          quantity: String(quantity),
          unitPrice: String(product.sellingPrice * (1 - discount / 100)),
        });
        setOrders((prev) => [created, ...prev]);
        setOrderOpen(false);
        toast.success('Sales order created', { description: `${created.id} · ${formatCurrency(created.total)}.` });
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }
    const total = Math.round(product.sellingPrice * quantity * (1 - discount / 100) * 1.08);
    const created: SalesOrder = {
      id: `SO-${10483 + orders.length - SALES_ORDERS.length}`,
      customer: orderForm.customer,
      company: orderForm.company,
      date: '2026-12-18',
      delivery: orderForm.delivery,
      items: quantity,
      total,
      status: 'Draft',
      owner: 'Aanya Kapoor',
      paid: false,
    };
    setOrders((prev) => [created, ...prev]);
    setOrderOpen(false);
    toast.success('Sales order drafted', { description: `${created.id} · ${formatCurrency(total)}.` });
  };

  const markInvoicePaid = (inv: Invoice) => {
    setInvoices((prev) => prev.map((i) => (i.id === inv.id ? { ...i, balance: 0, status: 'Paid' } : i)));
    toast.success(`${inv.id} marked as paid`, { description: `${formatCurrency(inv.balance)} recorded against ${inv.customer}.` });
  };

  const exportOrders = () => {
    downloadCsv(
      'nexora-sales-orders',
      ['Order', 'Customer', 'Company', 'Date', 'Delivery', 'Items', 'Total', 'Status', 'Owner'],
      orders.map((o) => [o.id, o.customer, o.company, o.date, o.delivery, o.items, o.total, o.status, o.owner]),
    );
    toast.success('Sales orders exported to CSV');
  };

  const printInvoice = (inv: Invoice) => {
    toast.success(`Invoice ${inv.id} ready to print`, { description: 'Use the browser print dialog to save a PDF copy.' });
  };

  const quoteColumns: Column<Quotation>[] = [
    {
      key: 'id',
      header: 'Quotation',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">Valid to {formatDate(row.validUntil)}</p>
        </div>
      ),
    },
    { key: 'company', header: 'Customer', sortValue: (row) => row.company, render: (row) => <div><p className="font-medium text-ink-2">{row.company}</p><p className="text-[11px] text-muted">{row.customer}</p></div> },
    { key: 'items', header: 'Qty', align: 'right', sortValue: (row) => row.items, render: (row) => row.items },
    { key: 'total', header: 'Value', align: 'right', sortValue: (row) => row.total, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.total)}</span> },
    { key: 'owner', header: 'Owner', render: (row) => <span className="text-[11.5px] text-muted">{row.owner}</span> },
    { key: 'status', header: 'Status', render: (row) => <Badge tone={QUOTE_TONE[row.status]}>{row.status}</Badge> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.status !== 'Accepted' && row.status !== 'Declined' && row.status !== 'Expired' ? (
          <button
            type="button"
            onClick={() => convertQuote(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
          >
            Convert to order <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : row.status === 'Accepted' ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Won
          </span>
        ) : null,
    },
  ];

  const orderColumns: Column<SalesOrder>[] = [
    {
      key: 'id',
      header: 'Order',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">{formatDate(row.date)}</p>
        </div>
      ),
    },
    { key: 'company', header: 'Customer', sortValue: (row) => row.company, render: (row) => <div><p className="font-medium text-ink-2">{row.company}</p><p className="text-[11px] text-muted">{row.customer}</p></div> },
    ...(USE_DEMO_ERP_DATA ? [{ key: 'delivery' as const, header: 'Delivery', sortValue: (row: SalesOrder) => row.delivery, render: (row: SalesOrder) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.delivery)}</span> }] : []),
    { key: 'items', header: 'Items', align: 'right', sortValue: (row) => row.items, render: (row) => row.items },
    { key: 'total', header: 'Total', align: 'right', sortValue: (row) => row.total, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.total)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    ...(USE_DEMO_ERP_DATA ? [{
      key: 'payment',
      header: 'Payment',
      render: (row: SalesOrder) => (row.paid ? <Badge tone="success">Paid</Badge> : <Badge tone="warning">Unpaid</Badge>),
    }] : []),
    {
      key: 'flow',
      header: '',
      align: 'right',
      render: (row) =>
        nextOrderStatus(row.status) !== row.status ? (
          <button
            type="button"
            onClick={() => advanceOrder(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
          >
            {nextOrderStatus(row.status)}
          </button>
        ) : null,
    },
  ];

  const invoiceColumns: Column<Invoice>[] = [
    {
      key: 'id',
      header: 'Invoice',
      sortValue: (row) => row.id,
      render: (row) => (
        <button type="button" onClick={() => setInvoice(row)} className="font-mono text-[11.5px] font-medium text-ink underline-offset-2 hover:text-accent hover:underline">
          {row.id}
        </button>
      ),
    },
    { key: 'customer', header: 'Customer', sortValue: (row) => row.customer, render: (row) => <span className="font-medium text-ink-2">{row.customer}</span> },
    { key: 'issued', header: 'Issued', sortValue: (row) => row.issued, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.issued)}</span> },
    { key: 'due', header: 'Due date', sortValue: (row) => row.due, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.due)}</span> },
    { key: 'amount', header: 'Amount', align: 'right', sortValue: (row) => row.amount, render: (row) => <span className="num text-ink-2">{formatCurrency(row.amount)}</span> },
    { key: 'balance', header: 'Balance', align: 'right', sortValue: (row) => row.balance, render: (row) => <span className={cn('num font-semibold', row.balance > 0 ? 'text-danger' : 'text-success')}>{formatCurrency(row.balance)}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <span className="inline-flex items-center gap-1">
          {row.balance > 0 ? (
            <button type="button" onClick={() => markInvoicePaid(row)} className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-success/30 hover:bg-success-bg hover:text-success">
              Mark paid
            </button>
          ) : null}
          <button type="button" onClick={() => printInvoice(row)} aria-label={`Print ${row.id}`} className="rounded-lg border border-line p-1.5 text-muted transition-colors hover:text-ink">
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </span>
      ),
    },
  ];

  const customerColumns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.name} size="xs" />
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="text-[11px] text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'company', header: 'Company', sortValue: (row) => row.company, render: (row) => <span className="font-medium text-ink-2">{row.company}</span> },
    ...(USE_DEMO_ERP_DATA ? [
      { key: 'city' as const, header: 'City', render: (row: Customer) => row.city },
      { key: 'revenue' as const, header: 'Revenue', align: 'right' as const, sortValue: (row: Customer) => row.revenue, render: (row: Customer) => <span className="num font-semibold text-ink">{formatCurrency(row.revenue)}</span> },
    ] : []),
    { key: 'since', header: 'Since', sortValue: (row) => row.since, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.since)}</span> },
    ...(USE_DEMO_ERP_DATA ? [{ key: 'health' as const, header: 'Health', render: (row: Customer) => <StatusBadge status={row.health} /> }] : []),
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" /> Sales · Quote to cash
          </>
        }
        title="From first quote to paid invoice."
        description={USE_DEMO_ERP_DATA ? 'Move quotations, sales orders and invoices through one connected flow, with live payment status.' : 'Review customers and sales orders, then persist supported order-status changes.'}
        actions={
          <>
            <Button variant="secondary" onClick={exportOrders}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            {USE_DEMO_ERP_DATA ? <Button variant="secondary" onClick={() => setQuoteOpen(true)}>
              <FileText className="h-4 w-4" aria-hidden="true" /> New quotation
            </Button> : null}
            <Button variant="primary" onClick={() => setOrderOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New order
            </Button>
          </>
        }
      />

      {USE_DEMO_ERP_DATA ? <section aria-label="Sales metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Order revenue" value={formatCurrency(revenue)} hint={`${orders.length} orders in view`} icon={<CircleDollarSign className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Outstanding" value={formatCurrency(outstanding)} hint={`${openInvoices.length} open invoices`} icon={<ReceiptText className="h-4 w-4" aria-hidden="true" />} tone={outstanding ? 'warning' : 'success'} />
        <StatTile label="Average order value" value={formatCurrency(avgOrder)} hint="Across all orders" icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Quotes accepted" value={formatNumber(acceptedQuotes)} hint={`${quotes.length} quotations in total`} icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />} tone="success" />
      </section> : <ApiDataNotice>Live API data: customers, products, sales orders, and order-status updates are stored in PostgreSQL. Quotes, invoices, and payments are not exposed by the current API.</ApiDataNotice>}

      <ViewTabs<SalesView>
        value={view}
        onChange={setView}
        options={[
          ...(USE_DEMO_ERP_DATA ? [{ value: 'overview' as const, label: 'Overview' }, { value: 'quotations' as const, label: 'Quotations', count: quotes.length }] : []),
          { value: 'orders', label: 'Orders', count: orders.length },
          ...(USE_DEMO_ERP_DATA ? [{ value: 'invoices' as const, label: 'Invoices', count: invoices.length }] : []),
          { value: 'customers', label: 'Customers', count: customers.length },
          ...(USE_DEMO_ERP_DATA ? [{ value: 'payments' as const, label: 'Payments', count: payments.length }] : []),
        ]}
      />

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard eyebrow="Performance" title="Revenue & profit" description="Last 6 months, in USD." className="xl:col-span-7">
            <TrendAreaChart
              data={salesPulse}
              xKey="month"
              series={[
                { key: 'revenue', label: 'Revenue', color: '#4f46e5' },
                { key: 'profit', label: 'Profit', color: '#c9f26b' },
              ]}
              height={260}
            />
          </ChartCard>
          <ChartCard eyebrow="Mix" title="Sales by category" description="Share of revenue by product line." className="xl:col-span-5">
            <DonutChart
              data={SALES_BY_CATEGORY.map((item) => ({ name: item.name, value: item.value, color: item.color }))}
              centerValue={formatCurrency(SALES_BY_CATEGORY.reduce((sum, i) => sum + i.value, 0), { compact: true })}
              centerLabel="Total"
              height={190}
            />
          </ChartCard>
          <Panel
            title="Recent orders"
            description="Latest orders and their next step."
            className="xl:col-span-7"
            actions={
              <Button size="sm" variant="secondary" onClick={() => setView('orders')}>
                All orders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            }
          >
            <ul className="divide-y divide-line">
              {orders.slice(0, 5).map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{order.company}</p>
                    <p className="truncate font-mono text-[10px] text-muted">
                      {order.id} · {formatDate(order.date)} · {order.owner}
                    </p>
                  </div>
                  <StatusBadge status={order.status.toLowerCase()} />
                  <span className="num w-20 text-right text-[12.5px] font-semibold text-ink">{formatCurrency(order.total)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Top customers" description="Lifetime revenue." className="xl:col-span-5">
            <HBarList
              items={[...customers]
                .sort((a, b) => b.revenue - a.revenue)
                .map((c) => ({ label: c.company, value: c.revenue, display: formatCurrency(c.revenue, { compact: true }), hint: c.health }))}
            />
          </Panel>
        </div>
      ) : null}

      {view === 'quotations' ? (
        <DataTable<Quotation>
          rows={quotes}
          columns={quoteColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.company} ${row.customer} ${row.owner}`}
          placeholder="Search quotations…"
          pageSize={6}
        />
      ) : null}

      {view === 'orders' ? (
        <DataTable<SalesOrder>
          rows={statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)}
          columns={orderColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.company} ${row.customer} ${row.owner}`}
          placeholder="Search sales orders…"
          pageSize={6}
          toolbar={
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | SalesStatus)} aria-label="Filter order status" className="w-40">
              <option value="all">All statuses</option>
              {ORDER_FLOW.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      {view === 'invoices' ? (
        <DataTable<Invoice>
          rows={invoices}
          columns={invoiceColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.customer} ${row.status}`}
          placeholder="Search invoices…"
          pageSize={6}
        />
      ) : null}

      {view === 'customers' ? (
        <DataTable<Customer>
          rows={customers}
          columns={customerColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.name} ${row.company} ${row.email} ${row.city}`}
          placeholder="Search customers…"
          pageSize={6}
        />
      ) : null}

      {view === 'payments' ? (
        <DataTable<PaymentRow>
          rows={payments}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.customer} ${row.invoice} ${row.method}`}
          placeholder="Search payments…"
          pageSize={6}
          columns={[
            { key: 'id', header: 'Payment reference', render: (row) => <span className="font-mono text-[11.5px] font-medium text-ink">{row.id}</span> },
            { key: 'customer', header: 'Customer', sortValue: (row) => row.customer, render: (row) => <span className="font-medium text-ink-2">{row.customer}</span> },
            { key: 'invoice', header: 'Invoice', render: (row) => <span className="font-mono text-[11px] text-muted">{row.invoice}</span> },
            { key: 'amount', header: 'Amount', align: 'right', sortValue: (row) => row.amount, render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.amount)}</span> },
            { key: 'method', header: 'Method', render: (row) => <Badge tone="neutral">{row.method}</Badge> },
            { key: 'date', header: 'Date', sortValue: (row) => row.date, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.date)}</span> },
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
          ]}
        />
      ) : null}

      {/* Quotation modal */}
      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title="New quotation"
        description="Price a product, apply a discount and set the validity window."
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuoteOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="quote-form">
              Save draft
            </Button>
          </>
        }
      >
        <form id="quote-form" onSubmit={submitQuote} className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer company" htmlFor="qt-company" className="sm:col-span-2">
            <Select
              id="qt-company"
              value={quoteForm.company}
              onChange={(e) => {
                const c = customers.find((item) => item.company === e.target.value);
                if (c) setQuoteForm({ ...quoteForm, company: c.company, customer: c.name });
              }}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.company}>
                  {c.company} · {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product" htmlFor="qt-product" className="sm:col-span-2">
            <Select id="qt-product" value={quoteForm.product} onChange={(e) => setQuoteForm({ ...quoteForm, product: e.target.value })}>
              {products.filter((p) => p.status === 'Active').map((p) => (
                <option key={p.id} value={p.sku}>
                  {p.name} · {formatCurrency(p.sellingPrice)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity" htmlFor="qt-qty">
            <Input id="qt-qty" type="number" min="1" value={quoteForm.quantity} onChange={(e) => setQuoteForm({ ...quoteForm, quantity: e.target.value })} />
          </Field>
          <Field label="Discount (%)" htmlFor="qt-discount">
            <Input id="qt-discount" type="number" min="0" max="100" value={quoteForm.discount} onChange={(e) => setQuoteForm({ ...quoteForm, discount: e.target.value })} />
          </Field>
          <Field label="Valid until" htmlFor="qt-valid" className="sm:col-span-2">
            <Input id="qt-valid" type="date" value={quoteForm.validUntil} onChange={(e) => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} />
          </Field>
        </form>
      </Modal>

      {/* Order modal */}
      <Modal
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        title="New sales order"
        description={USE_DEMO_ERP_DATA ? 'Orders begin as a draft. Confirm them to reserve stock.' : 'Create a draft from an existing customer and product. Delivery scheduling is not yet supported.'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOrderOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="so-form">
              Save draft
            </Button>
          </>
        }
      >
        <form id="so-form" onSubmit={submitOrder} className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer company" htmlFor="so-company" className="sm:col-span-2">
            <Select
              id="so-company"
              value={orderForm.company}
              onChange={(e) => {
                const c = customers.find((item) => item.company === e.target.value);
                if (c) setOrderForm({ ...orderForm, company: c.company, customer: c.name });
              }}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.company}>
                  {c.company} · {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Product" htmlFor="so-product" className="sm:col-span-2">
            <Select id="so-product" value={orderForm.product} onChange={(e) => setOrderForm({ ...orderForm, product: e.target.value })}>
              {products.filter((p) => p.status === 'Active').map((p) => (
                <option key={p.id} value={p.sku}>
                  {p.name} · {formatCurrency(p.sellingPrice)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity" htmlFor="so-qty">
            <Input id="so-qty" type="number" min="1" value={orderForm.quantity} onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })} />
          </Field>
          <Field label="Discount (%)" htmlFor="so-discount">
            <Input id="so-discount" type="number" min="0" max="100" value={orderForm.discount} onChange={(e) => setOrderForm({ ...orderForm, discount: e.target.value })} />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Delivery date" htmlFor="so-delivery" className="sm:col-span-2">
            <Input id="so-delivery" type="date" value={orderForm.delivery} onChange={(e) => setOrderForm({ ...orderForm, delivery: e.target.value })} />
          </Field> : null}
        </form>
      </Modal>

      {/* Invoice preview */}
      <Modal
        open={Boolean(invoice)}
        onClose={() => setInvoice(null)}
        title={invoice ? `Invoice ${invoice.id}` : 'Invoice'}
        description={invoice ? `${invoice.customer} · issued ${formatDate(invoice.issued)} · due ${formatDate(invoice.due)}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInvoice(null)}>
              Close
            </Button>
            {invoice ? (
              <Button variant="primary" onClick={() => printInvoice(invoice)}>
                <Printer className="h-4 w-4" aria-hidden="true" /> Print / Save PDF
              </Button>
            ) : null}
          </>
        }
      >
        {invoice ? (
          <div className="overflow-hidden rounded-2xl border border-line">
            <div className="flex items-start justify-between gap-4 bg-nav p-5 text-white">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-lime">Tax invoice</p>
                <p className="mt-1 text-[19px] font-semibold tracking-[-0.03em]">Nexora</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[11px] text-nav-muted">{invoice.id}</p>
                <StatusBadge status={invoice.status.toLowerCase()} className="mt-1.5" />
              </div>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <p className="eyebrow">Billed to</p>
                <p className="mt-1.5 text-[13.5px] font-semibold text-ink">{invoice.customer}</p>
                <p className="text-[11.5px] text-muted">Accounts payable</p>
              </div>
              <dl className="space-y-1.5 text-[12px] sm:text-right">
                <div className="flex justify-between gap-4 sm:justify-end">
                  <dt className="text-muted">Issued</dt>
                  <dd className="font-medium text-ink">{formatDate(invoice.issued)}</dd>
                </div>
                <div className="flex justify-between gap-4 sm:justify-end">
                  <dt className="text-muted">Due</dt>
                  <dd className="font-medium text-ink">{formatDate(invoice.due)}</dd>
                </div>
              </dl>
            </div>
            <div className="border-t border-line px-5 py-3 text-[12.5px]">
              <div className="flex justify-between py-1.5">
                <span className="text-muted">Invoice amount</span>
                <span className="num font-medium text-ink">{formatCurrency(invoice.amount)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-muted">Paid to date</span>
                <span className="num font-medium text-success">{formatCurrency(invoice.amount - invoice.balance)}</span>
              </div>
              <div className="mt-1 flex justify-between rounded-xl bg-surface-2 px-3 py-2.5">
                <span className="font-semibold text-ink">Outstanding balance</span>
                <span className="num font-semibold text-ink">{formatCurrency(invoice.balance)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
