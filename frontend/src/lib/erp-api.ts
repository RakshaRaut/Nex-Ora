import { api, type ApiEnvelope } from '@/lib/api';
import type {
  Customer,
  Employee,
  EmployeeStatus,
  Lead,
  LeadStage,
  Product,
  PurchaseOrder,
  PurchaseStatus,
  SalesOrder,
  SalesStatus,
} from '@/types';
import type { LedgerAccount, StockMovement } from '@/data/modules';

type DecimalValue = number | string;

interface ApiLead {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  stage: string;
  value: DecimalValue;
  createdAt: string;
}

interface ApiCustomer {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  createdAt: string;
}

interface ApiProduct {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  unit: string;
  purchasePrice: DecimalValue;
  sellingPrice: DecimalValue;
  reorderLevel: DecimalValue;
  isActive: boolean;
  createdAt: string;
  category?: { name: string } | null;
}

interface ApiStock {
  productId: string;
  onHand: DecimalValue;
  reserved: DecimalValue;
  warehouse: { name: string };
}

interface ApiMovement {
  id: string;
  quantity: DecimalValue;
  type: string;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
  product: { name: string; sku: string };
}

interface ApiSalesOrder {
  id: string;
  reference: string;
  status: string;
  subtotal: DecimalValue;
  total: DecimalValue;
  createdAt: string;
  customer: ApiCustomer;
  items: Array<{ quantity: DecimalValue }>;
}

interface ApiPurchaseOrder {
  id: string;
  reference: string;
  status: string;
  total: DecimalValue;
  createdAt: string;
  supplier: { name: string };
  items: Array<{ id: string }>;
}

interface ApiTrialBalance {
  accountId: string;
  code: string;
  name: string;
  debit: DecimalValue;
  credit: DecimalValue;
}

interface ApiAccount {
  id: string;
  code: string;
  name: string;
  type: string;
}

interface ApiEmployee {
  id: string;
  name: string;
  email: string;
  designation: string | null;
  status: string;
  joinedAt: string;
  department: { name: string } | null;
}

async function getData<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const response = await api.get<ApiEnvelope<T>>(path, { params });
  return response.data.data;
}

async function postData<T>(path: string, body?: unknown): Promise<T> {
  const response = await api.post<ApiEnvelope<T>>(path, body);
  return response.data.data;
}

function asNumber(value: DecimalValue | null | undefined): number {
  return typeof value === 'number' ? value : Number(value ?? 0);
}

const LEAD_STAGES: Record<string, LeadStage> = {
  NEW: 'New',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};

function mapLead(row: ApiLead): Lead {
  return {
    id: row.id,
    name: row.name,
    company: row.company || '—',
    email: row.email || '—',
    phone: '—',
    source: '—',
    owner: '—',
    stage: LEAD_STAGES[row.stage] ?? 'New',
    value: asNumber(row.value),
    probability: 0,
    closeDate: '—',
    accent: '#4f46e5',
  };
}

function mapCustomer(row: ApiCustomer): Customer {
  return {
    id: row.id,
    name: row.name,
    company: row.company || row.name,
    email: row.email || '—',
    phone: row.phone || '—',
    city: '—',
    revenue: 0,
    since: row.createdAt,
    health: 'Good',
  };
}

function mapProduct(row: ApiProduct, stocks: ApiStock[]): Product {
  const productStocks = stocks.filter((stock) => stock.productId === row.id);
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description || '',
    category: row.category?.name || 'Uncategorized',
    brand: '—',
    unit: row.unit,
    purchasePrice: asNumber(row.purchasePrice),
    sellingPrice: asNumber(row.sellingPrice),
    stock: productStocks.reduce((sum, stock) => sum + asNumber(stock.onHand), 0),
    reserved: productStocks.reduce((sum, stock) => sum + asNumber(stock.reserved), 0),
    incoming: 0,
    reorder: asNumber(row.reorderLevel),
    warehouse: [...new Set(productStocks.map((stock) => stock.warehouse.name))].join(', ') || '—',
    status: row.isActive ? 'Active' : 'Archived',
    accent: '#4f46e5',
  };
}

const MOVEMENT_TYPES: Record<string, StockMovement['type']> = {
  IN: 'In',
  OUT: 'Out',
  TRANSFER: 'Transfer',
  ADJUSTMENT: 'Adjustment',
  RETURN: 'Return',
};

function mapMovement(row: ApiMovement): StockMovement {
  return {
    id: row.id,
    date: row.createdAt,
    product: row.product.name,
    sku: row.product.sku,
    type: MOVEMENT_TYPES[row.type.toUpperCase()] ?? 'Adjustment',
    qty: asNumber(row.quantity),
    warehouse: '—',
    reference: [row.referenceType, row.referenceId].filter(Boolean).join(' · ') || '—',
    user: '—',
  };
}

const SALES_STATUSES: Record<string, SalesStatus> = {
  DRAFT: 'Draft',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

function mapSalesOrder(row: ApiSalesOrder): SalesOrder {
  return {
    id: row.reference,
    apiId: row.id,
    customer: row.customer.name,
    company: row.customer.company || row.customer.name,
    date: row.createdAt,
    delivery: '—',
    items: row.items.reduce((sum, item) => sum + asNumber(item.quantity), 0),
    total: asNumber(row.total || row.subtotal),
    status: SALES_STATUSES[row.status] ?? 'Draft',
    owner: '—',
    paid: false,
  };
}

const PURCHASE_STATUSES: Record<string, PurchaseStatus> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  SENT: 'Sent to supplier',
  PARTIALLY_RECEIVED: 'Partially received',
  RECEIVED: 'Received',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
};

function mapPurchaseOrder(row: ApiPurchaseOrder): PurchaseOrder {
  return {
    id: row.reference,
    apiId: row.id,
    supplier: row.supplier.name,
    date: row.createdAt,
    expected: '—',
    items: row.items.length,
    total: asNumber(row.total),
    status: PURCHASE_STATUSES[row.status] ?? 'Draft',
    owner: '—',
  };
}

function mapEmployeeStatus(status: string): EmployeeStatus {
  if (status === 'ON_LEAVE') return 'On leave';
  if (status === 'PROBATION') return 'Probation';
  if (status === 'INACTIVE') return 'Inactive';
  return 'Active';
}

function mapEmployee(row: ApiEmployee): Employee {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: '—',
    department: row.department?.name || 'Unassigned',
    designation: row.designation || 'Team Member',
    status: mapEmployeeStatus(row.status),
    joined: row.joinedAt,
    location: '—',
    manager: '—',
    leaveBalance: 0,
    attendance: 0,
  };
}

export async function listLeads(): Promise<Lead[]> {
  return (await getData<ApiLead[]>('/crm/leads')).map(mapLead);
}

export async function createLead(input: { name: string; company: string; email?: string; value: string; stage: LeadStage }): Promise<Lead> {
  const row = await postData<ApiLead>('/crm/leads', {
    ...input,
    stage: input.stage.toUpperCase().replace(' ', '_'),
  });
  return mapLead(row);
}

export async function convertLead(id: string): Promise<void> {
  await postData<ApiCustomer>(`/crm/leads/${id}/convert`);
}

export async function listCustomers(): Promise<Customer[]> {
  return (await getData<ApiCustomer[]>('/crm/customers')).map(mapCustomer);
}

export async function listProducts(): Promise<Product[]> {
  const [rows, stocks] = await Promise.all([
    getData<ApiProduct[]>('/inventory/products', { limit: 100 }),
    getData<ApiStock[]>('/inventory/stock'),
  ]);
  return rows.map((row) => mapProduct(row, stocks));
}

export async function listMovements(): Promise<StockMovement[]> {
  return (await getData<ApiMovement[]>('/inventory/movements')).map(mapMovement);
}

export async function createProduct(input: {
  sku: string;
  name: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  reorderLevel: string;
}): Promise<Product> {
  const row = await postData<ApiProduct>('/inventory/products', input);
  return mapProduct(row, []);
}

export async function listSalesOrders(): Promise<SalesOrder[]> {
  return (await getData<ApiSalesOrder[]>('/sales/orders')).map(mapSalesOrder);
}

export async function createSalesOrder(input: {
  customerId: string;
  productId: string;
  quantity: string;
  unitPrice: string;
}): Promise<SalesOrder> {
  const row = await postData<ApiSalesOrder>('/sales/orders', {
    customerId: input.customerId,
    items: [{ productId: input.productId, quantity: input.quantity, unitPrice: input.unitPrice }],
  });
  return mapSalesOrder(row);
}

export async function setSalesOrderStatus(id: string, status: string): Promise<SalesOrder> {
  const row = await postData<ApiSalesOrder>(`/sales/orders/${id}/status`, { status });
  return mapSalesOrder(row);
}

export async function listPurchaseOrders(): Promise<PurchaseOrder[]> {
  return (await getData<ApiPurchaseOrder[]>('/procurement/purchase-orders')).map(mapPurchaseOrder);
}

export async function advancePurchaseOrder(id: string, status: 'SUBMITTED' | 'APPROVED'): Promise<PurchaseOrder> {
  const action = status === 'SUBMITTED' ? 'submit' : 'approve';
  const row = await postData<ApiPurchaseOrder>(`/procurement/purchase-orders/${id}/${action}`);
  return mapPurchaseOrder(row);
}

export async function listTrialBalance(): Promise<LedgerAccount[]> {
  const [rows, accounts] = await Promise.all([
    getData<ApiTrialBalance[]>('/finance/reports/trial-balance'),
    getData<ApiAccount[]>('/finance/accounts'),
  ]);
  const accountTypes: Record<string, LedgerAccount['type']> = {
    ASSET: 'Asset',
    LIABILITY: 'Liability',
    EQUITY: 'Equity',
    REVENUE: 'Revenue',
    EXPENSE: 'Expense',
  };
  return rows.map((row) => {
    const account = accounts.find((item) => item.id === row.accountId);
    return {
      code: row.code,
      name: row.name,
      type: accountTypes[account?.type ?? ''] ?? 'Asset',
      debit: asNumber(row.debit),
      credit: asNumber(row.credit),
    };
  });
}

export async function listEmployees(): Promise<Employee[]> {
  return (await getData<ApiEmployee[]>('/hr/employees')).map(mapEmployee);
}

export async function createEmployee(input: { name: string; email: string; designation?: string }): Promise<Employee> {
  const row = await postData<ApiEmployee>('/hr/employees', input);
  return mapEmployee(row);
}
