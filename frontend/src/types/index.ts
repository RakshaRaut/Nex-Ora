export type TrendDirection = 'up' | 'down';

export interface Kpi {
  id: string;
  label: string;
  value: number;
  format: 'currency' | 'number' | 'percent';
  change: number;
  trend: TrendDirection;
  note: string;
  spark: number[];
}

export interface MonthlyPoint {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
  orders: number;
  purchases: number;
}

export type EmployeeStatus = 'Active' | 'On leave' | 'Probation' | 'Inactive';

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  status: EmployeeStatus;
  joined: string;
  location: string;
  manager: string;
  leaveBalance: number;
  attendance: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  reserved: number;
  incoming: number;
  reorder: number;
  warehouse: string;
  status: 'Active' | 'Archived';
  accent: string;
}

export type LeadStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  owner: string;
  stage: LeadStage;
  value: number;
  probability: number;
  closeDate: string;
  accent: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  revenue: number;
  since: string;
  health: 'Excellent' | 'Good' | 'At risk';
}

export type SalesStatus = 'Draft' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Completed' | 'Cancelled';

export interface SalesOrder {
  id: string;
  apiId?: string;
  customer: string;
  company: string;
  date: string;
  delivery: string;
  items: number;
  total: number;
  status: SalesStatus;
  owner: string;
  paid: boolean;
}

export type PurchaseStatus =
  | 'Draft'
  | 'Submitted'
  | 'Approved'
  | 'Sent to supplier'
  | 'Partially received'
  | 'Received'
  | 'Closed'
  | 'Cancelled';

export interface PurchaseOrder {
  id: string;
  apiId?: string;
  supplier: string;
  date: string;
  expected: string;
  items: number;
  total: number;
  status: PurchaseStatus;
  owner: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  category: string;
  terms: string;
  rating: number;
  spend: number;
  status: 'Active' | 'Under review' | 'Paused';
}

export interface Invoice {
  id: string;
  customer: string;
  issued: string;
  due: string;
  amount: number;
  balance: number;
  status: 'Paid' | 'Partially paid' | 'Overdue' | 'Sent';
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
  type: 'sales' | 'inventory' | 'people' | 'finance' | 'ai';
}

export type NotificationCategory =
  | 'HR'
  | 'Sales'
  | 'Procurement'
  | 'Inventory'
  | 'Finance'
  | 'Manufacturing'
  | 'System'
  | 'AI Assistant';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  time: string;
  read: boolean;
  href?: string;
}

export interface ReportDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Sales' | 'Finance' | 'Operations' | 'People';
  updated: string;
  accent: string;
}

export interface ApprovalItem {
  id: string;
  title: string;
  requester: string;
  meta: string;
  amount?: string;
  type: 'purchase' | 'leave' | 'expense';
}

export interface SearchResult {
  id: string;
  group: 'Employees' | 'Products' | 'Customers' | 'Suppliers' | 'Orders' | 'Invoices' | 'Assets';
  title: string;
  subtitle: string;
  href: string;
}

export interface Organization {
  id: string;
  name: string;
  industry: string;
  plan: string;
  currency: string;
  country: string;
}

export interface AttendanceRecord {
  id: string;
  employee: string;
  department: string;
  date: string;
  checkIn: string;
  checkOut: string;
  hours: number;
  status: 'Present' | 'Late' | 'Remote' | 'Absent';
}

export interface LeaveRequest {
  id: string;
  employee: string;
  type: 'Annual' | 'Sick' | 'Casual' | 'Parental';
  from: string;
  to: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}
