import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Boxes,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Factory,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  PackageSearch,
  ReceiptText,
  Settings2,
  ShoppingCart,
  Sparkles,
  Truck,
  UserRound,
  UsersRound,
  Warehouse,
  Wrench,
} from 'lucide-react';

export interface NavChild {
  label: string;
  to: string;
  view?: string;
}

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: string;
  children?: NavChild[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
      { label: 'Nexora AI', to: '/ai', icon: Sparkles, badge: 'New' },
      { label: 'Reports', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'People & customers',
    items: [
      {
        label: 'Human Resources',
        to: '/hr',
        icon: UsersRound,
        children: [
          { label: 'Overview', to: '/hr', view: 'overview' },
          { label: 'Employees', to: '/hr?view=employees', view: 'employees' },
          { label: 'Attendance', to: '/hr?view=attendance', view: 'attendance' },
          { label: 'Leave', to: '/hr?view=leave', view: 'leave' },
          { label: 'Payroll', to: '/hr?view=payroll', view: 'payroll' },
        ],
      },
      {
        label: 'CRM',
        to: '/crm',
        icon: BriefcaseBusiness,
        children: [
          { label: 'Pipeline', to: '/crm', view: 'pipeline' },
          { label: 'Leads', to: '/crm?view=leads', view: 'leads' },
          { label: 'Contacts', to: '/crm?view=contacts', view: 'contacts' },
          { label: 'Companies', to: '/crm?view=companies', view: 'companies' },
        ],
      },
    ],
  },
  {
    label: 'Operations',
    items: [
      {
        label: 'Inventory',
        to: '/inventory',
        icon: Boxes,
        children: [
          { label: 'Overview', to: '/inventory', view: 'overview' },
          { label: 'Products', to: '/inventory?view=products', view: 'products' },
          { label: 'Stock levels', to: '/inventory?view=stock', view: 'stock' },
          { label: 'Movements', to: '/inventory?view=movements', view: 'movements' },
        ],
      },
      { label: 'Warehouses', to: '/warehouses', icon: Warehouse },
      { label: 'Procurement', to: '/procurement', icon: ClipboardList },
      {
        label: 'Sales',
        to: '/sales',
        icon: ShoppingCart,
        children: [
          { label: 'Overview', to: '/sales', view: 'overview' },
          { label: 'Orders', to: '/sales?view=orders', view: 'orders' },
          { label: 'Invoices', to: '/sales?view=invoices', view: 'invoices' },
          { label: 'Customers', to: '/sales?view=customers', view: 'customers' },
        ],
      },
      {
        label: 'Finance',
        to: '/finance',
        icon: Landmark,
        children: [
          { label: 'Overview', to: '/finance', view: 'overview' },
          { label: 'Invoices', to: '/finance?view=invoices', view: 'invoices' },
          { label: 'Expenses', to: '/finance?view=expenses', view: 'expenses' },
          { label: 'Ledger', to: '/finance?view=ledger', view: 'ledger' },
        ],
      },
      { label: 'Manufacturing', to: '/manufacturing', icon: Factory },
      { label: 'Assets', to: '/assets', icon: Wrench },
    ],
  },
];

export const FOOTER_NAV: NavItem[] = [
  { label: 'Settings', to: '/settings', icon: Settings2 },
];

export const MODULE_ICONS: Record<string, LucideIcon> = {
  hr: UsersRound,
  crm: BriefcaseBusiness,
  inventory: Boxes,
  warehouses: Warehouse,
  procurement: ClipboardList,
  sales: ShoppingCart,
  finance: Landmark,
  manufacturing: Factory,
  assets: Wrench,
  reports: BarChart3,
  settings: Settings2,
  notifications: FolderKanban,
  ai: Sparkles,
};

export function isChildActive(child: NavChild, pathname: string, view: string | null) {
  const [childPath, query] = child.to.split('?');
  if (childPath !== pathname) return false;
  if (!query) return !view || view === child.view;
  const childView = new URLSearchParams(query).get('view');
  return childView === view;
}

export function isNavItemActive(item: NavItem, pathname: string, view: string | null) {
  if (item.children) {
    return pathname === item.to || item.children.some((child) => isChildActive(child, pathname, view));
  }
  return item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
}

const BREADCRUMB_MAP: Record<string, string> = {
  '/': 'Dashboard',
  '/ai': 'Nexora AI',
  '/reports': 'Reports & Analytics',
  '/hr': 'Human Resources',
  '/crm': 'CRM',
  '/inventory': 'Inventory',
  '/warehouses': 'Warehouses',
  '/procurement': 'Procurement',
  '/sales': 'Sales',
  '/finance': 'Finance',
  '/manufacturing': 'Manufacturing',
  '/assets': 'Asset Management',
  '/settings': 'Settings',
  '/notifications': 'Notifications',
};

const VIEW_LABELS: Record<string, string> = {
  employees: 'Employees',
  attendance: 'Attendance',
  leave: 'Leave management',
  payroll: 'Payroll',
  leads: 'Leads',
  contacts: 'Contacts',
  companies: 'Companies',
  products: 'Products',
  stock: 'Stock levels',
  movements: 'Stock movements',
  orders: 'Sales orders',
  invoices: 'Invoices',
  customers: 'Customers',
  expenses: 'Expenses',
  ledger: 'General ledger',
  profile: 'My profile',
  organization: 'Organization',
  team: 'Users & roles',
};

export function getBreadcrumbs(pathname: string, search: string) {
  const crumbs: { label: string; to?: string }[] = [{ label: 'Workspace', to: '/' }];
  const title = BREADCRUMB_MAP[pathname] ?? 'Workspace';
  if (pathname !== '/') crumbs.push({ label: title, to: pathname === '/ai' || pathname === '/reports' ? undefined : pathname });
  else crumbs.push({ label: 'Dashboard' });

  const view = new URLSearchParams(search).get('view');
  if (view && pathname !== '/settings' && VIEW_LABELS[view]) {
    crumbs.push({ label: VIEW_LABELS[view] });
  }
  if (pathname === '/settings') {
    const tab = new URLSearchParams(search).get('tab') ?? 'profile';
    if (VIEW_LABELS[tab]) crumbs.push({ label: VIEW_LABELS[tab] });
  }
  return crumbs;
}

/** Search hints for the command palette. */
export const SEARCH_SCOPES = [
  { group: 'Employees', icon: UserRound, href: '/hr?view=employees' },
  { group: 'Products', icon: PackageSearch, href: '/inventory?view=products' },
  { group: 'Customers', icon: Building2, href: '/crm?view=contacts' },
  { group: 'Suppliers', icon: Truck, href: '/procurement' },
  { group: 'Orders', icon: ShoppingCart, href: '/sales?view=orders' },
  { group: 'Invoices', icon: ReceiptText, href: '/finance?view=invoices' },
  { group: 'Assets', icon: Wrench, href: '/assets' },
] as const;
