import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Boxes,
  Download,
  Package,
  PackagePlus,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn, downloadCsv, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { askCopilot } from '@/lib/copilot';
import { normalizeApiError, USE_DEMO_ERP_DATA } from '@/lib/api';
import { createProduct as createProductApi, listMovements, listProducts } from '@/lib/erp-api';
import { PRODUCTS, STOCK_DISTRIBUTION } from '@/data/demo';
import { STOCK_MOVEMENTS, WAREHOUSES, type MovementType, type StockMovement } from '@/data/modules';
import type { Product } from '@/types';
import { ApiDataNotice } from '@/components/common/ApiDataNotice';
import { PageHeader, ChartCard } from '@/components/common';
import { Badge, Button, Field, Input, Modal, Progress, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, StatTile, ViewTabs, type Column } from '@/components/ui/table';
import { DonutChart, HBarList, Panel } from '@/components/ui/charts';

type InventoryView = 'overview' | 'products' | 'stock' | 'movements';

const CATEGORIES = Array.from(new Set(PRODUCTS.map((p) => p.category)));
const MOVEMENT_ICON: Record<MovementType, typeof ArrowDownToLine> = {
  In: ArrowDownToLine,
  Out: ArrowUpFromLine,
  Transfer: ArrowLeftRight,
  Adjustment: RotateCcw,
  Return: RotateCcw,
};
const MOVEMENT_TONE: Record<MovementType, string> = {
  In: 'bg-success-bg text-success',
  Out: 'bg-accent-soft text-accent',
  Transfer: 'bg-warning-bg text-warning',
  Adjustment: 'bg-surface-3 text-ink-2',
  Return: 'bg-info-bg text-info',
};

export function InventoryPage() {
  const [viewParam, setView] = useQueryParam('view', USE_DEMO_ERP_DATA ? 'overview' : 'products');
  const availableViews: InventoryView[] = USE_DEMO_ERP_DATA ? ['overview', 'products', 'stock', 'movements'] : ['products', 'stock', 'movements'];
  const view = (availableViews.includes(viewParam as InventoryView) ? viewParam : USE_DEMO_ERP_DATA ? 'overview' : 'products') as InventoryView;

  const [products, setProducts] = useState<Product[]>(USE_DEMO_ERP_DATA ? PRODUCTS : []);
  const [movements, setMovements] = useState<StockMovement[]>(USE_DEMO_ERP_DATA ? STOCK_MOVEMENTS : []);
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [movementType, setMovementType] = useState<'all' | MovementType>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: CATEGORIES[0],
    brand: 'Northstar',
    unit: 'pcs',
    purchasePrice: '100',
    sellingPrice: '180',
    stock: '50',
    reorder: '20',
    warehouse: WAREHOUSES[0].name,
  });
  const categories = USE_DEMO_ERP_DATA ? CATEGORIES : [...new Set(products.map((product) => product.category))];

  useEffect(() => {
    if (USE_DEMO_ERP_DATA) return;
    void Promise.all([listProducts(), listMovements()])
      .then(([apiProducts, apiMovements]) => {
        setProducts(apiProducts);
        setMovements(apiMovements);
      })
      .catch((error: unknown) => toast.error(normalizeApiError(error).message));
  }, []);

  const activeProducts = products.filter((p) => p.status === 'Active');
  const lowStock = activeProducts.filter((p) => p.stock < p.reorder).sort((a, b) => a.stock / a.reorder - b.stock / b.reorder);
  const inventoryValue = products.reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
  const incomingUnits = products.reduce((sum, p) => sum + p.incoming, 0);
  const reservedUnits = products.reduce((sum, p) => sum + p.reserved, 0);

  const categoryMix = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of activeProducts) {
      map.set(product.category, (map.get(product.category) ?? 0) + product.stock * product.purchasePrice);
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label, value, display: formatCurrency(value, { compact: true }) }))
      .sort((a, b) => b.value - a.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  const warehouseMix = useMemo(() => {
    const map = new Map<string, { units: number; value: number; skus: number }>();
    for (const product of activeProducts) {
      const row = map.get(product.warehouse) ?? { units: 0, value: 0, skus: 0 };
      row.units += product.stock;
      row.value += product.stock * product.purchasePrice;
      row.skus += 1;
      map.set(product.warehouse, row);
    }
    return [...map.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) => (category === 'all' || p.category === category) && (status === 'all' || p.status === status),
      ),
    [products, category, status],
  );

  const exportProducts = () => {
    downloadCsv(
      'nexora-products',
      ['SKU', 'Name', 'Category', 'Brand', 'Unit', 'Purchase price', 'Selling price', 'Stock', 'Reordered at', 'Warehouse', 'Status'],
      filteredProducts.map((p) => [p.sku, p.name, p.category, p.brand, p.unit, p.purchasePrice, p.sellingPrice, p.stock, p.reorder, p.warehouse, p.status]),
    );
    toast.success('Product catalog exported', { description: `${filteredProducts.length} rows written to CSV.` });
  };

  const submitProduct = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) {
      toast.error('SKU and product name are required');
      return;
    }
    if (products.some((p) => p.sku.toLowerCase() === form.sku.trim().toLowerCase())) {
      toast.error('That SKU already exists');
      return;
    }
    if (!USE_DEMO_ERP_DATA) {
      try {
        const created = await createProductApi({
          sku: form.sku.trim().toUpperCase(),
          name: form.name.trim(),
          unit: form.unit,
          purchasePrice: String(Math.max(0, Number(form.purchasePrice) || 0)),
          sellingPrice: String(Math.max(0, Number(form.sellingPrice) || 0)),
          reorderLevel: String(Math.max(0, Number(form.reorder) || 0)),
        });
        setProducts((prev) => [created, ...prev]);
        setAddOpen(false);
        setForm({ ...form, sku: '', name: '' });
        toast.success('Product added', { description: `${created.name} is now in the catalog.` });
      } catch (error: unknown) {
        toast.error(normalizeApiError(error).message);
      }
      return;
    }

    const created: Product = {
      id: `PRD-${String(products.length + 1).padStart(3, '0')}`,
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      description: 'Added from the product catalog.',
      category: form.category,
      brand: form.brand.trim() || 'Northstar',
      unit: form.unit,
      purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(form.sellingPrice) || 0),
      stock: Math.max(0, Number(form.stock) || 0),
      reserved: 0,
      incoming: 0,
      reorder: Math.max(0, Number(form.reorder) || 0),
      warehouse: form.warehouse,
      status: 'Active',
      accent: '#4f46e5',
    };
    setProducts((prev) => [created, ...prev]);
    setAddOpen(false);
    setForm({ ...form, sku: '', name: '' });
    toast.success('Product added', { description: `${created.name} is now in the catalog.` });
  };

  const archiveProduct = (product: Product) => {
    if (!USE_DEMO_ERP_DATA) return;
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, status: p.status === 'Active' ? 'Archived' : 'Active' } : p)));
    toast.success(product.status === 'Active' ? 'Product archived' : 'Product restored', { description: product.name });
  };

  const replenish = (product: Product) => {
    if (!USE_DEMO_ERP_DATA) return;
    toast.success('Replenishment started', { description: `Draft requisition prepared for ${product.name} (${product.reorder * 2 - product.stock} ${product.unit}).` });
  };

  const productColumns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: row.accent }}>
            <Package className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="truncate font-mono text-[10.5px] text-muted">{row.sku}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', sortValue: (row) => row.category, render: (row) => <Badge tone="neutral">{row.category}</Badge> },
    { key: 'purchase', header: 'Cost', align: 'right', sortValue: (row) => row.purchasePrice, render: (row) => <span className="num">{formatCurrency(row.purchasePrice)}</span> },
    { key: 'selling', header: 'Price', align: 'right', sortValue: (row) => row.sellingPrice, render: (row) => <span className="num font-medium text-ink">{formatCurrency(row.sellingPrice)}</span> },
    {
      key: 'stock',
      header: 'On hand',
      align: 'right',
      sortValue: (row) => row.stock,
      render: (row) => (
        <span className={cn('num font-medium', row.stock < row.reorder ? 'text-danger' : 'text-ink')}>
          {formatNumber(row.stock)} <span className="font-sans text-[10.5px] font-normal text-muted">{row.unit}</span>
        </span>
      ),
    },
    { key: 'warehouse', header: 'Warehouse', render: (row) => <span className="text-[11.5px] text-muted">{row.warehouse}</span> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => archiveProduct(row)}
          disabled={!USE_DEMO_ERP_DATA}
          className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          {row.status === 'Active' ? 'Archive' : 'Restore'}
        </button>
      ),
    },
  ];

  const movementColumns: Column<StockMovement>[] = [
    {
      key: 'id',
      header: 'Reference',
      sortValue: (row) => row.id,
      render: (row) => (
        <div>
          <p className="font-mono text-[11.5px] font-medium text-ink">{row.id}</p>
          <p className="font-mono text-[10px] text-muted">{row.reference}</p>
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
      key: 'type',
      header: 'Type',
      render: (row) => {
        const Icon = MOVEMENT_ICON[row.type];
        return (
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium', MOVEMENT_TONE[row.type])}>
            <Icon className="h-3 w-3" aria-hidden="true" /> {row.type}
          </span>
        );
      },
    },
    {
      key: 'qty',
      header: 'Quantity',
      align: 'right',
      sortValue: (row) => row.qty,
      render: (row) => (
        <span className={cn('num font-semibold', row.qty >= 0 ? 'text-success' : 'text-danger')}>
          {row.qty >= 0 ? '+' : ''}
          {formatNumber(row.qty)}
        </span>
      ),
    },
    { key: 'warehouse', header: 'Warehouse', render: (row) => row.warehouse },
    { key: 'user', header: 'By', render: (row) => <span className="text-[11.5px] text-muted">{row.user}</span> },
    { key: 'date', header: 'Date', sortValue: (row) => row.date, render: (row) => <span className="font-mono text-[10.5px] text-muted">{formatDate(row.date)}</span> },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <Boxes className="h-3.5 w-3.5" aria-hidden="true" /> Inventory · Stock intelligence
          </>
        }
        title="Know what you have. Before you run out."
        description="Live stock positions, movement history and reorder signals across every warehouse."
        actions={
          <>
            <Button variant="secondary" onClick={exportProducts}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <PackagePlus className="h-4 w-4" aria-hidden="true" /> Add product
            </Button>
          </>
        }
      />

      <section aria-label="Inventory metrics" className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="Active SKUs" value={formatNumber(activeProducts.length)} hint={`${CATEGORIES.length} categories`} icon={<Package className="h-4 w-4" aria-hidden="true" />} tone="accent" />
        <StatTile label="Inventory value" value={formatCurrency(inventoryValue)} hint="At purchase cost" icon={<Boxes className="h-4 w-4" aria-hidden="true" />} tone="lime" />
        <StatTile label="Low stock alerts" value={formatNumber(lowStock.length)} hint="Below reorder level" icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />} tone={lowStock.length ? 'danger' : 'success'} />
        <StatTile label="Incoming stock" value={formatNumber(incomingUnits)} hint={`${formatNumber(reservedUnits)} units reserved`} icon={<ArrowDownToLine className="h-4 w-4" aria-hidden="true" />} tone="info" />
      </section>

      <ViewTabs<InventoryView>
        value={view}
        onChange={setView}
        options={[
          ...(USE_DEMO_ERP_DATA ? [{ value: 'overview' as const, label: 'Overview' }] : []),
          { value: 'products', label: 'Products', count: products.length },
          { value: 'stock', label: 'Stock levels' },
          { value: 'movements', label: 'Movements', count: movements.length },
        ]}
      />

      {!USE_DEMO_ERP_DATA ? <ApiDataNotice>Live API data: products, on-hand stock, and stock movements are read from PostgreSQL. Warehouse setup, opening stock adjustments, and product archiving are not yet exposed by the API.</ApiDataNotice> : null}

      {view === 'overview' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <ChartCard
            eyebrow="Attention"
            title="Low stock alerts"
            description="Products below their reorder level, most urgent first."
            className="xl:col-span-7"
            actions={
              <Button size="sm" variant="secondary" onClick={() => askCopilot('Which products are below reorder level?')}>
                <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Ask Copilot
              </Button>
            }
          >
            <ul className="space-y-2.5">
              {lowStock.map((product) => {
                const ratio = Math.round((product.stock / product.reorder) * 100);
                return (
                  <li key={product.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/50 p-3.5 transition-colors hover:border-line-strong">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[12.5px] font-semibold text-ink">{product.name}</p>
                        <span className="num shrink-0 text-[11.5px] font-medium text-danger">
                          {product.stock} / {product.reorder} {product.unit}
                        </span>
                      </div>
                      <Progress value={ratio} tone="danger" className="mt-2" label={`${product.name} stock level`} />
                      <p className="mt-1.5 text-[11px] text-muted">
                        {product.warehouse} · {product.incoming ? `${product.incoming} incoming` : 'No open replenishment'}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => replenish(product)} className="shrink-0" disabled={!USE_DEMO_ERP_DATA}>
                      Replenish
                    </Button>
                  </li>
                );
              })}
              {lowStock.length === 0 ? <p className="py-6 text-center text-[12.5px] text-muted">All products are above their reorder level.</p> : null}
            </ul>
          </ChartCard>

          <div className="grid gap-4 xl:col-span-5">
            <ChartCard eyebrow="Valuation" title="Stock distribution" description="Inventory value by category.">
              <DonutChart
                data={STOCK_DISTRIBUTION.map((item) => ({ name: item.name, value: item.value, color: item.color }))}
                centerValue={formatCurrency(inventoryValue, { compact: true })}
                centerLabel="On hand"
                height={190}
              />
            </ChartCard>
            <Panel title="Value by category" description="At purchase cost.">
              <HBarList items={categoryMix} />
            </Panel>
          </div>

          <Panel title="Stock by warehouse" description="Units, SKUs and value in each location." className="xl:col-span-12">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {warehouseMix.map(([name, row]) => {
                const wh = WAREHOUSES.find((w) => w.name === name);
                return (
                  <div key={name} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-semibold text-ink">{name}</p>
                      {wh ? <Badge tone="neutral">{wh.code}</Badge> : null}
                    </div>
                    <p className="num mt-2 text-[22px] font-semibold leading-none text-ink">{formatNumber(row.units)} <span className="font-sans text-[11px] font-normal text-muted">units</span></p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                      <span>{row.skus} SKUs</span>
                      <span className="num font-medium text-ink-2">{formatCurrency(row.value)}</span>
                    </div>
                    {wh ? (
                      <>
                        <Progress value={wh.capacity} tone={wh.capacity > 85 ? 'danger' : wh.capacity > 60 ? 'accent' : 'success'} className="mt-3" label={`${name} capacity`} />
                        <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted">{wh.capacity}% capacity used</p>
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      ) : null}

      {view === 'products' ? (
        <DataTable<Product>
          rows={filteredProducts}
          columns={productColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.name} ${row.sku} ${row.category} ${row.brand} ${row.warehouse}`}
          placeholder="Search products, SKUs…"
          pageSize={8}
          toolbar={
            <>
              <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className="w-36">
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
              <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status" className="w-32">
                <option value="all">All statuses</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
              </Select>
            </>
          }
        />
      ) : null}

      {view === 'stock' ? (
        <DataTable<Product>
          rows={activeProducts}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.name} ${row.sku} ${row.warehouse}`}
          placeholder="Search stock…"
          pageSize={8}
          columns={[
            {
              key: 'product',
              header: 'Product',
              sortValue: (row) => row.name,
              render: (row) => (
                <div>
                  <p className="font-medium text-ink">{row.name}</p>
                  <p className="font-mono text-[10px] text-muted">{row.sku}</p>
                </div>
              ),
            },
            { key: 'warehouse', header: 'Warehouse', sortValue: (row) => row.warehouse, render: (row) => row.warehouse },
            { key: 'available', header: 'Available', align: 'right', sortValue: (row) => row.stock - row.reserved, render: (row) => <span className="num font-semibold text-ink">{formatNumber(row.stock - row.reserved)}</span> },
            { key: 'reserved', header: 'Reserved', align: 'right', sortValue: (row) => row.reserved, render: (row) => <span className="num text-muted">{formatNumber(row.reserved)}</span> },
            ...(USE_DEMO_ERP_DATA ? [{ key: 'incoming' as const, header: 'Incoming', align: 'right' as const, sortValue: (row: Product) => row.incoming, render: (row: Product) => <span className="num text-info">{row.incoming ? `+${formatNumber(row.incoming)}` : '—'}</span> }] : []),
            { key: 'reorder', header: 'Reorder at', align: 'right', sortValue: (row) => row.reorder, render: (row) => <span className="num text-muted">{formatNumber(row.reorder)}</span> },
            {
              key: 'signal',
              header: 'Signal',
              render: (row) =>
                row.stock < row.reorder ? (
                  <Badge tone="danger">Low stock</Badge>
                ) : row.stock < row.reorder * 1.5 ? (
                  <Badge tone="warning">Watch</Badge>
                ) : (
                  <Badge tone="success">Healthy</Badge>
                ),
            },
          ]}
        />
      ) : null}

      {view === 'movements' ? (
        <DataTable<StockMovement>
          rows={movementType === 'all' ? movements : movements.filter((m) => m.type === movementType)}
          columns={movementColumns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.product} ${row.sku} ${row.reference} ${row.warehouse} ${row.user}`}
          placeholder="Search movements…"
          pageSize={8}
          toolbar={
            <Select value={movementType} onChange={(event) => setMovementType(event.target.value as 'all' | MovementType)} aria-label="Filter movement type" className="w-36">
              <option value="all">All types</option>
              {(['In', 'Out', 'Transfer', 'Adjustment', 'Return'] as const).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          }
        />
      ) : null}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add product"
        description={USE_DEMO_ERP_DATA ? 'Create a catalog item. Stock starts at the opening quantity you enter.' : 'Create a catalog item. Stock levels are managed separately.'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="product-form">
              <Plus className="h-4 w-4" aria-hidden="true" /> Save product
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={submitProduct} className="grid gap-4 sm:grid-cols-2">
          <Field label="SKU" htmlFor="prod-sku" required>
            <Input id="prod-sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="PMP-NX-900" required />
          </Field>
          <Field label="Product name" htmlFor="prod-name" required>
            <Input id="prod-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Booster Pump BX-900" required />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Category" htmlFor="prod-category">
            <Select id="prod-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field> : null}
          {USE_DEMO_ERP_DATA ? <Field label="Brand" htmlFor="prod-brand">
            <Input id="prod-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          </Field> : null}
          <Field label="Unit" htmlFor="prod-unit">
            <Select id="prod-unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              {['pcs', 'set', 'box', 'kg', 'm'].map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </Select>
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Warehouse" htmlFor="prod-warehouse">
            <Select id="prod-warehouse" value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })}>
              {WAREHOUSES.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field> : null}
          <Field label="Purchase price (USD)" htmlFor="prod-cost">
            <Input id="prod-cost" type="number" min="0" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} />
          </Field>
          <Field label="Selling price (USD)" htmlFor="prod-price">
            <Input id="prod-price" type="number" min="0" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
          </Field>
          {USE_DEMO_ERP_DATA ? <Field label="Opening stock" htmlFor="prod-stock">
            <Input id="prod-stock" type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </Field> : null}
          <Field label="Reorder level" htmlFor="prod-reorder">
            <Input id="prod-reorder" type="number" min="0" value={form.reorder} onChange={(e) => setForm({ ...form, reorder: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
