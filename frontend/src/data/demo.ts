import type {
  ActivityItem,
  ApprovalItem,
  AttendanceRecord,
  Customer,
  Employee,
  Invoice,
  Kpi,
  Lead,
  LeaveRequest,
  MonthlyPoint,
  NotificationItem,
  Organization,
  Product,
  PurchaseOrder,
  ReportDefinition,
  SalesOrder,
  SearchResult,
  Supplier,
} from '@/types';

/**
 * Local demo dataset. Every screen that consumes this data is labelled as a
 * demo workspace until VITE_USE_DEMO_DATA=false and the NestJS API is wired.
 */
export const DEMO_ORGS: Organization[] = [
  { id: 'northstar', name: 'Northstar Industries', industry: 'Industrial manufacturing', plan: 'Scale', currency: 'USD', country: 'United States' },
  { id: 'atlas', name: 'Atlas Components', industry: 'Distribution', plan: 'Growth', currency: 'USD', country: 'Canada' },
];

export const KPIS: Kpi[] = [
  { id: 'revenue', label: 'Total revenue', value: 1284500, format: 'currency', change: 12.4, trend: 'up', note: 'vs. previous period', spark: [42, 48, 45, 58, 55, 69, 64, 74, 80, 76, 88, 96] },
  { id: 'profit', label: 'Net profit', value: 500300, format: 'currency', change: 18.2, trend: 'up', note: '38.9% margin', spark: [20, 24, 22, 27, 31, 29, 36, 34, 41, 44, 47, 52] },
  { id: 'orders', label: 'Total orders', value: 1284, format: 'number', change: 8.6, trend: 'up', note: '94 awaiting fulfilment', spark: [52, 58, 55, 63, 61, 70, 72, 68, 78, 82, 80, 91] },
  { id: 'expenses', label: 'Total expenses', value: 784200, format: 'currency', change: 4.1, trend: 'up', note: 'Within monthly budget', spark: [38, 40, 39, 43, 41, 45, 46, 44, 49, 51, 50, 54] },
  { id: 'customers', label: 'Total customers', value: 342, format: 'number', change: 5.2, trend: 'up', note: '24 added this quarter', spark: [30, 31, 32, 33, 35, 36, 37, 38, 39, 40, 41, 42] },
  { id: 'inventory', label: 'Inventory value', value: 892400, format: 'currency', change: 1.8, trend: 'down', note: '5 SKUs below reorder', spark: [70, 72, 75, 74, 77, 76, 74, 73, 71, 70, 69, 68] },
  { id: 'purchase', label: 'Pending purchase orders', value: 18, format: 'number', change: 3.0, trend: 'down', note: '$146.2k committed', spark: [24, 23, 22, 21, 23, 20, 19, 21, 20, 19, 18, 18] },
  { id: 'employees', label: 'Employee count', value: 248, format: 'number', change: 3.0, trend: 'up', note: '12 open positions', spark: [220, 222, 226, 228, 230, 234, 236, 238, 240, 243, 246, 248] },
];

export const MONTHLY: MonthlyPoint[] = [
  { month: 'Jan', revenue: 74200, expenses: 48900, profit: 25300, orders: 72, purchases: 38200 },
  { month: 'Feb', revenue: 78600, expenses: 51200, profit: 27400, orders: 78, purchases: 40100 },
  { month: 'Mar', revenue: 86400, expenses: 53800, profit: 32600, orders: 86, purchases: 42600 },
  { month: 'Apr', revenue: 82100, expenses: 55100, profit: 27000, orders: 81, purchases: 45800 },
  { month: 'May', revenue: 93700, expenses: 57400, profit: 36300, orders: 94, purchases: 44200 },
  { month: 'Jun', revenue: 98900, expenses: 59600, profit: 39300, orders: 99, purchases: 48700 },
  { month: 'Jul', revenue: 104600, expenses: 62100, profit: 42500, orders: 106, purchases: 51300 },
  { month: 'Aug', revenue: 101200, expenses: 63800, profit: 37400, orders: 101, purchases: 53600 },
  { month: 'Sep', revenue: 112800, expenses: 65400, profit: 47400, orders: 112, purchases: 52100 },
  { month: 'Oct', revenue: 118400, expenses: 68300, profit: 50100, orders: 118, purchases: 56400 },
  { month: 'Nov', revenue: 124900, expenses: 71200, profit: 53700, orders: 124, purchases: 58900 },
  { month: 'Dec', revenue: 131800, expenses: 73400, profit: 58400, orders: 132, purchases: 60300 },
];

export const REVENUE_SERIES = MONTHLY.map((m) => ({
  month: m.month,
  revenue: Math.round((m.revenue * 10.4) / 10),
  expenses: Math.round((m.expenses * 10.2) / 10),
  profit: Math.round((m.profit * 10.6) / 10),
  forecast: Math.round((m.revenue * 10.4 * (1 + 0.045)) / 10),
}));

export const ORDER_STATUS = [
  { name: 'Completed', value: 668, color: '#4f46e5' },
  { name: 'Processing', value: 294, color: '#7c83f5' },
  { name: 'Shipped', value: 180, color: '#c9f26b' },
  { name: 'Pending', value: 103, color: '#f2b866' },
  { name: 'Cancelled', value: 39, color: '#e6e3dc' },
];

export const SALES_BY_CATEGORY = [
  { name: 'Pumps', value: 386000, color: '#4f46e5' },
  { name: 'Valves', value: 294000, color: '#7c83f5' },
  { name: 'Sensors', value: 241000, color: '#c9f26b' },
  { name: 'Fittings', value: 178000, color: '#f2b866' },
  { name: 'Service', value: 123500, color: '#94a3b8' },
];

export const STOCK_DISTRIBUTION = [
  { name: 'Finished goods', value: 392400, units: 8640, color: '#4f46e5' },
  { name: 'Raw materials', value: 288600, units: 12480, color: '#7c83f5' },
  { name: 'Components', value: 134200, units: 6120, color: '#c9f26b' },
  { name: 'Packaging', value: 77200, units: 4300, color: '#f2b866' },
];

export const DEPARTMENTS = [
  { name: 'Production', headcount: 86, color: '#4f46e5' },
  { name: 'Operations', headcount: 38, color: '#7c83f5' },
  { name: 'Sales', headcount: 34, color: '#c9f26b' },
  { name: 'Research & Dev', headcount: 24, color: '#f2b866' },
  { name: 'Finance', headcount: 18, color: '#94a3b8' },
  { name: 'People', headcount: 12, color: '#67c7b1' },
  { name: 'Support', headcount: 36, color: '#d5d1c8' },
];

export const EMPLOYEES: Employee[] = [
  { id: 'NX-1042', name: 'Aarav Mehta', email: 'aarav.mehta@northstar.demo', phone: '+1 415 555 0142', department: 'Operations', designation: 'VP of Operations', status: 'Active', joined: '2022-03-14', location: 'San Francisco', manager: 'Aanya Kapoor', leaveBalance: 14, attendance: 98 },
  { id: 'NX-1088', name: 'Sofia Ramirez', email: 'sofia.ramirez@northstar.demo', phone: '+1 415 555 0188', department: 'Sales', designation: 'Enterprise Account Executive', status: 'Active', joined: '2023-01-09', location: 'Austin', manager: 'Marcus Chen', leaveBalance: 11, attendance: 96 },
  { id: 'NX-1124', name: 'Ethan Walker', email: 'ethan.walker@northstar.demo', phone: '+1 415 555 0124', department: 'Production', designation: 'Shift Supervisor', status: 'On leave', joined: '2021-08-22', location: 'Portland', manager: 'Priya Nair', leaveBalance: 7, attendance: 92 },
  { id: 'NX-1107', name: 'Priya Nair', email: 'priya.nair@northstar.demo', phone: '+1 415 555 0107', department: 'Production', designation: 'Plant Manager', status: 'Active', joined: '2020-06-02', location: 'Portland', manager: 'Aarav Mehta', leaveBalance: 16, attendance: 99 },
  { id: 'NX-1156', name: 'Marcus Chen', email: 'marcus.chen@northstar.demo', phone: '+1 415 555 0156', department: 'Sales', designation: 'Sales Director', status: 'Active', joined: '2022-10-17', location: 'Austin', manager: 'Aanya Kapoor', leaveBalance: 9, attendance: 95 },
  { id: 'NX-1190', name: 'Naomi Okafor', email: 'naomi.okafor@northstar.demo', phone: '+1 415 555 0190', department: 'Finance', designation: 'Financial Controller', status: 'Active', joined: '2023-04-03', location: 'Remote', manager: 'Aanya Kapoor', leaveBalance: 18, attendance: 97 },
  { id: 'NX-1173', name: 'Liam O’Connor', email: 'liam.oconnor@northstar.demo', phone: '+1 415 555 0173', department: 'Research & Dev', designation: 'Senior Product Engineer', status: 'Probation', joined: '2026-10-01', location: 'Remote', manager: 'Priya Nair', leaveBalance: 5, attendance: 94 },
  { id: 'NX-1115', name: 'Hana Sato', email: 'hana.sato@northstar.demo', phone: '+1 415 555 0115', department: 'People', designation: 'People Partner', status: 'Active', joined: '2022-07-11', location: 'San Francisco', manager: 'Aanya Kapoor', leaveBalance: 12, attendance: 98 },
  { id: 'NX-1201', name: 'Diego Alvarez', email: 'diego.alvarez@northstar.demo', phone: '+1 415 555 0201', department: 'Operations', designation: 'Supply Chain Analyst', status: 'Active', joined: '2024-02-19', location: 'Portland', manager: 'Aarav Mehta', leaveBalance: 10, attendance: 93 },
  { id: 'NX-1184', name: 'Zara Hussain', email: 'zara.hussain@northstar.demo', phone: '+1 415 555 0184', department: 'Sales', designation: 'Account Executive', status: 'Active', joined: '2023-09-25', location: 'Austin', manager: 'Marcus Chen', leaveBalance: 13, attendance: 96 },
  { id: 'NX-1093', name: 'Noah Williams', email: 'noah.williams@northstar.demo', phone: '+1 415 555 0193', department: 'Production', designation: 'CNC Technician', status: 'Active', joined: '2021-11-08', location: 'Portland', manager: 'Priya Nair', leaveBalance: 8, attendance: 91 },
  { id: 'NX-1212', name: 'Mei Lin', email: 'mei.lin@northstar.demo', phone: '+1 415 555 0212', department: 'Finance', designation: 'Payroll Specialist', status: 'Active', joined: '2024-06-10', location: 'Remote', manager: 'Naomi Okafor', leaveBalance: 15, attendance: 99 },
  { id: 'NX-1065', name: 'Oliver Bennett', email: 'oliver.bennett@northstar.demo', phone: '+1 415 555 0165', department: 'Research & Dev', designation: 'Mechanical Engineer', status: 'Inactive', joined: '2020-09-14', location: 'Portland', manager: 'Priya Nair', leaveBalance: 0, attendance: 86 },
  { id: 'NX-1198', name: 'Amara Mensah', email: 'amara.mensah@northstar.demo', phone: '+1 415 555 0198', department: 'Support', designation: 'Customer Success Lead', status: 'Active', joined: '2023-12-04', location: 'Remote', manager: 'Marcus Chen', leaveBalance: 11, attendance: 97 },
];

export const ATTENDANCE: AttendanceRecord[] = [
  { id: 'ATT-901', employee: 'Aarav Mehta', department: 'Operations', date: '2026-12-17', checkIn: '08:52', checkOut: '—', hours: 7.4, status: 'Present' },
  { id: 'ATT-902', employee: 'Sofia Ramirez', department: 'Sales', date: '2026-12-17', checkIn: '09:18', checkOut: '—', hours: 7.1, status: 'Late' },
  { id: 'ATT-903', employee: 'Priya Nair', department: 'Production', date: '2026-12-17', checkIn: '07:41', checkOut: '—', hours: 8.6, status: 'Present' },
  { id: 'ATT-904', employee: 'Naomi Okafor', department: 'Finance', date: '2026-12-17', checkIn: '09:02', checkOut: '—', hours: 7.3, status: 'Remote' },
  { id: 'ATT-905', employee: 'Diego Alvarez', department: 'Operations', date: '2026-12-17', checkIn: '08:47', checkOut: '—', hours: 7.5, status: 'Present' },
  { id: 'ATT-906', employee: 'Zara Hussain', department: 'Sales', date: '2026-12-17', checkIn: '09:24', checkOut: '—', hours: 7.0, status: 'Late' },
  { id: 'ATT-907', employee: 'Noah Williams', department: 'Production', date: '2026-12-17', checkIn: '—', checkOut: '—', hours: 0, status: 'Absent' },
  { id: 'ATT-908', employee: 'Mei Lin', department: 'Finance', date: '2026-12-17', checkIn: '08:36', checkOut: '—', hours: 7.7, status: 'Remote' },
];

export const LEAVE_REQUESTS: LeaveRequest[] = [
  { id: 'LV-2041', employee: 'Ethan Walker', type: 'Annual', from: '2026-12-14', to: '2026-12-18', days: 5, reason: 'Family winter trip', status: 'Approved' },
  { id: 'LV-2042', employee: 'Liam O’Connor', type: 'Sick', from: '2026-12-18', to: '2026-12-18', days: 1, reason: 'Medical appointment', status: 'Pending' },
  { id: 'LV-2043', employee: 'Sofia Ramirez', type: 'Annual', from: '2026-12-22', to: '2026-12-24', days: 3, reason: 'Holiday travel', status: 'Pending' },
  { id: 'LV-2044', employee: 'Diego Alvarez', type: 'Casual', from: '2026-12-28', to: '2026-12-29', days: 2, reason: 'Personal errand', status: 'Pending' },
  { id: 'LV-2045', employee: 'Noah Williams', type: 'Annual', from: '2027-01-05', to: '2027-01-09', days: 5, reason: 'Winter break', status: 'Pending' },
  { id: 'LV-2039', employee: 'Hana Sato', type: 'Casual', from: '2026-12-04', to: '2026-12-04', days: 1, reason: 'Personal day', status: 'Approved' },
  { id: 'LV-2038', employee: 'Mei Lin', type: 'Sick', from: '2026-11-20', to: '2026-11-21', days: 2, reason: 'Flu recovery', status: 'Rejected' },
];

export const PAYROLL = [
  { id: 'PR-2026-12', name: 'Aarav Mehta', department: 'Operations', gross: 12400, deductions: 2680, net: 9720, status: 'Scheduled' as const },
  { id: 'PR-2026-12', name: 'Priya Nair', department: 'Production', gross: 10800, deductions: 2290, net: 8510, status: 'Scheduled' as const },
  { id: 'PR-2026-12', name: 'Sofia Ramirez', department: 'Sales', gross: 7600, deductions: 1480, net: 6120, status: 'Scheduled' as const },
  { id: 'PR-2026-12', name: 'Naomi Okafor', department: 'Finance', gross: 9800, deductions: 2060, net: 7740, status: 'Scheduled' as const },
  { id: 'PR-2026-12', name: 'Liam O’Connor', department: 'Research & Dev', gross: 8400, deductions: 1720, net: 6680, status: 'Scheduled' as const },
  { id: 'PR-2026-12', name: 'Zara Hussain', department: 'Sales', gross: 6800, deductions: 1310, net: 5490, status: 'Scheduled' as const },
];

export const LEADS: Lead[] = [
  { id: 'LD-301', name: 'Daniel Foster', company: 'Brightline Energy', email: 'daniel@brightline.demo', phone: '+1 312 555 0144', source: 'Referral', owner: 'Sofia Ramirez', stage: 'New', value: 48000, probability: 20, closeDate: '2027-01-16', accent: '#4f46e5' },
  { id: 'LD-302', name: 'Camila Duarte', company: 'Vero Logistics', email: 'camila@vero.demo', phone: '+1 305 555 0198', source: 'Inbound', owner: 'Zara Hussain', stage: 'New', value: 26500, probability: 20, closeDate: '2027-01-22', accent: '#f2b866' },
  { id: 'LD-303', name: 'Jonas Berg', company: 'Nordvik Marine', email: 'jonas@nordvik.demo', phone: '+47 555 0122', source: 'Trade show', owner: 'Sofia Ramirez', stage: 'Qualified', value: 72000, probability: 35, closeDate: '2027-01-09', accent: '#67c7b1' },
  { id: 'LD-304', name: 'Rina Patel', company: 'Kestrel Pharma', email: 'rina@kestrel.demo', phone: '+1 617 555 0171', source: 'Outbound', owner: 'Marcus Chen', stage: 'Qualified', value: 38500, probability: 35, closeDate: '2027-01-28', accent: '#7c83f5' },
  { id: 'LD-305', name: 'Theo Laurent', company: 'Helios Foods', email: 'theo@helios.demo', phone: '+33 555 0166', source: 'Partner', owner: 'Zara Hussain', stage: 'Proposal', value: 94000, probability: 55, closeDate: '2027-01-12', accent: '#4f46e5' },
  { id: 'LD-306', name: 'Maya Thompson', company: 'Cedar Ridge Mining', email: 'maya@cedarridge.demo', phone: '+1 720 555 0139', source: 'Inbound', owner: 'Sofia Ramirez', stage: 'Proposal', value: 61200, probability: 55, closeDate: '2027-01-19', accent: '#c9f26b' },
  { id: 'LD-307', name: 'Omar Haddad', company: 'Gulf Coast Water', email: 'omar@gulfcoast.demo', phone: '+971 555 0154', source: 'Referral', owner: 'Marcus Chen', stage: 'Negotiation', value: 148000, probability: 72, closeDate: '2026-12-29', accent: '#f2b866' },
  { id: 'LD-308', name: 'Elena Petrova', company: 'AstraChem', email: 'elena@astrachem.demo', phone: '+49 555 0108', source: 'Outbound', owner: 'Sofia Ramirez', stage: 'Negotiation', value: 83500, probability: 70, closeDate: '2027-01-06', accent: '#7c83f5' },
  { id: 'LD-309', name: 'Lucas Martin', company: 'Harbor Foods', email: 'lucas@harbor.demo', phone: '+1 206 555 0183', source: 'Inbound', owner: 'Zara Hussain', stage: 'Won', value: 42000, probability: 100, closeDate: '2026-12-11', accent: '#67c7b1' },
  { id: 'LD-310', name: 'Grace Kim', company: 'Lumen Robotics', email: 'grace@lumen.demo', phone: '+1 408 555 0126', source: 'Partner', owner: 'Marcus Chen', stage: 'Won', value: 67500, probability: 100, closeDate: '2026-12-08', accent: '#4f46e5' },
  { id: 'LD-311', name: 'Victor Silva', company: 'Andes Beverages', email: 'victor@andes.demo', phone: '+55 555 0175', source: 'Trade show', owner: 'Sofia Ramirez', stage: 'Lost', value: 31000, probability: 0, closeDate: '2026-12-02', accent: '#94a3b8' },
];

export const CUSTOMERS: Customer[] = [
  { id: 'CU-1001', name: 'Olivia Chen', company: 'Harbor Foods', email: 'olivia@harbor.demo', phone: '+1 206 555 0102', city: 'Seattle', revenue: 186400, since: '2023-02-11', health: 'Excellent' },
  { id: 'CU-1002', name: 'Samuel Adeyemi', company: 'Lumen Robotics', email: 'samuel@lumen.demo', phone: '+1 408 555 0118', city: 'San Jose', revenue: 142800, since: '2024-05-19', health: 'Excellent' },
  { id: 'CU-1003', name: 'Freya Larsen', company: 'Nordvik Marine', email: 'freya@nordvik.demo', phone: '+47 555 0133', city: 'Bergen', revenue: 98700, since: '2023-09-01', health: 'Good' },
  { id: 'CU-1004', name: 'Arjun Kapoor', company: 'Kestrel Pharma', email: 'arjun@kestrel.demo', phone: '+1 617 555 0127', city: 'Boston', revenue: 76200, since: '2025-01-22', health: 'Good' },
  { id: 'CU-1005', name: 'Isabella Rossi', company: 'Helios Foods', email: 'isabella@helios.demo', phone: '+39 555 0161', city: 'Milan', revenue: 54800, since: '2025-07-14', health: 'At risk' },
  { id: 'CU-1006', name: 'David Osei', company: 'Cedar Ridge Mining', email: 'david@cedarridge.demo', phone: '+1 720 555 0148', city: 'Denver', revenue: 48900, since: '2026-03-08', health: 'Good' },
];

export const PRODUCTS: Product[] = [
  { id: 'PRD-001', sku: 'PMP-CX-450', name: 'Centrifugal Pump CX-450', description: 'High-flow stainless steel centrifugal pump for continuous industrial duty.', category: 'Pumps', brand: 'Northstar', unit: 'pcs', purchasePrice: 840, sellingPrice: 1290, stock: 142, reserved: 38, incoming: 60, reorder: 50, warehouse: 'Portland Main', status: 'Active', accent: '#4f46e5' },
  { id: 'PRD-002', sku: 'VLV-GT-200', name: 'Gate Valve GT-200', description: 'Cast iron gate valve, flanged ends, 200mm nominal bore.', category: 'Valves', brand: 'Northstar', unit: 'pcs', purchasePrice: 210, sellingPrice: 349, stock: 38, reserved: 12, incoming: 80, reorder: 60, warehouse: 'Portland Main', status: 'Active', accent: '#0ea5e9' },
  { id: 'PRD-003', sku: 'SNR-PT-100', name: 'Pressure Transmitter PT-100', description: 'Digital pressure transmitter with 4–20mA output and IP67 housing.', category: 'Sensors', brand: 'Sensora', unit: 'pcs', purchasePrice: 175, sellingPrice: 289, stock: 24, reserved: 9, incoming: 50, reorder: 40, warehouse: 'Austin Hub', status: 'Active', accent: '#c9f26b' },
  { id: 'PRD-004', sku: 'FTG-SS-050', name: 'Stainless Elbow 50mm', description: '316L stainless steel 90° elbow fitting with tri-clamp connection.', category: 'Fittings', brand: 'Northstar', unit: 'pcs', purchasePrice: 28, sellingPrice: 54, stock: 824, reserved: 110, incoming: 0, reorder: 300, warehouse: 'Portland Main', status: 'Active', accent: '#94a3b8' },
  { id: 'PRD-005', sku: 'PMP-CX-220', name: 'Centrifugal Pump CX-220', description: 'Compact centrifugal pump for mid-duty process lines.', category: 'Pumps', brand: 'Northstar', unit: 'pcs', purchasePrice: 520, sellingPrice: 815, stock: 76, reserved: 22, incoming: 24, reorder: 35, warehouse: 'Austin Hub', status: 'Active', accent: '#4f46e5' },
  { id: 'PRD-006', sku: 'SNR-FL-300', name: 'Flow Sensor FL-300', description: 'Inline thermal mass flow sensor with Modbus RTU interface.', category: 'Sensors', brand: 'Sensora', unit: 'pcs', purchasePrice: 310, sellingPrice: 489, stock: 12, reserved: 6, incoming: 30, reorder: 25, warehouse: 'Austin Hub', status: 'Active', accent: '#f2b866' },
  { id: 'PRD-007', sku: 'VLV-BF-150', name: 'Butterfly Valve BF-150', description: 'Wafer-style butterfly valve with EPDM seat, 150mm.', category: 'Valves', brand: 'Northstar', unit: 'pcs', purchasePrice: 148, sellingPrice: 239, stock: 214, reserved: 42, incoming: 0, reorder: 70, warehouse: 'Portland Main', status: 'Active', accent: '#67c7b1' },
  { id: 'PRD-008', sku: 'FTG-CP-075', name: 'Tri-Clamp Coupling 75mm', description: 'Sanitary stainless coupling with silicone gasket.', category: 'Fittings', brand: 'Northstar', unit: 'pcs', purchasePrice: 18, sellingPrice: 36, stock: 1460, reserved: 180, incoming: 0, reorder: 400, warehouse: 'Portland Main', status: 'Active', accent: '#94a3b8' },
  { id: 'PRD-009', sku: 'PMP-DG-600', name: 'Dosing Pump DG-600', description: 'Precision diaphragm dosing pump with PVDF wetted parts.', category: 'Pumps', brand: 'Northstar', unit: 'pcs', purchasePrice: 690, sellingPrice: 1050, stock: 9, reserved: 5, incoming: 20, reorder: 20, warehouse: 'Portland Main', status: 'Active', accent: '#f2b866' },
  { id: 'PRD-010', sku: 'SNR-TM-210', name: 'Temperature Probe TM-210', description: 'PT100 RTD probe with spring-loaded tip and M12 connector.', category: 'Sensors', brand: 'Sensora', unit: 'pcs', purchasePrice: 64, sellingPrice: 112, stock: 302, reserved: 36, incoming: 0, reorder: 80, warehouse: 'Austin Hub', status: 'Active', accent: '#67c7b1' },
  { id: 'PRD-011', sku: 'VLV-CH-100', name: 'Check Valve CH-100', description: 'Spring-assisted inline check valve, 100mm, PN16.', category: 'Valves', brand: 'Northstar', unit: 'pcs', purchasePrice: 88, sellingPrice: 149, stock: 18, reserved: 7, incoming: 40, reorder: 30, warehouse: 'Portland Main', status: 'Active', accent: '#4f46e5' },
  { id: 'PRD-012', sku: 'KIT-MNT-010', name: 'Pump Mounting Kit', description: 'Vibration-isolating mounting kit with stainless fasteners.', category: 'Accessories', brand: 'Northstar', unit: 'set', purchasePrice: 42, sellingPrice: 79, stock: 64, reserved: 8, incoming: 0, reorder: 25, warehouse: 'Austin Hub', status: 'Archived', accent: '#94a3b8' },
];

export const SALES_ORDERS: SalesOrder[] = [
  { id: 'SO-10482', customer: 'Olivia Chen', company: 'Harbor Foods', date: '2026-12-17', delivery: '2026-12-23', items: 6, total: 28450, status: 'Processing', owner: 'Sofia Ramirez', paid: true },
  { id: 'SO-10481', customer: 'Samuel Adeyemi', company: 'Lumen Robotics', date: '2026-12-16', delivery: '2026-12-22', items: 3, total: 14200, status: 'Confirmed', owner: 'Zara Hussain', paid: false },
  { id: 'SO-10480', customer: 'Freya Larsen', company: 'Nordvik Marine', date: '2026-12-16', delivery: '2026-12-30', items: 8, total: 46750, status: 'Shipped', owner: 'Sofia Ramirez', paid: true },
  { id: 'SO-10479', customer: 'Arjun Kapoor', company: 'Kestrel Pharma', date: '2026-12-15', delivery: '2026-12-21', items: 4, total: 19800, status: 'Delivered', owner: 'Marcus Chen', paid: false },
  { id: 'SO-10478', customer: 'Isabella Rossi', company: 'Helios Foods', date: '2026-12-15', delivery: '2027-01-04', items: 11, total: 62400, status: 'Processing', owner: 'Zara Hussain', paid: true },
  { id: 'SO-10477', customer: 'David Osei', company: 'Cedar Ridge Mining', date: '2026-12-14', delivery: '2026-12-20', items: 2, total: 9650, status: 'Completed', owner: 'Sofia Ramirez', paid: true },
  { id: 'SO-10476', customer: 'Olivia Chen', company: 'Harbor Foods', date: '2026-12-13', delivery: '2026-12-19', items: 5, total: 21300, status: 'Completed', owner: 'Marcus Chen', paid: true },
  { id: 'SO-10475', customer: 'Samuel Adeyemi', company: 'Lumen Robotics', date: '2026-12-12', delivery: '2026-12-18', items: 1, total: 5400, status: 'Draft', owner: 'Zara Hussain', paid: false },
];

export const INVOICES: Invoice[] = [
  { id: 'INV-20841', customer: 'Harbor Foods', issued: '2026-12-01', due: '2026-12-31', amount: 28450, balance: 0, status: 'Paid' },
  { id: 'INV-20842', customer: 'Lumen Robotics', issued: '2026-12-03', due: '2027-01-02', amount: 14200, balance: 14200, status: 'Sent' },
  { id: 'INV-20843', customer: 'Nordvik Marine', issued: '2026-11-24', due: '2026-12-24', amount: 46750, balance: 0, status: 'Paid' },
  { id: 'INV-20844', customer: 'Kestrel Pharma', issued: '2026-11-20', due: '2026-12-05', amount: 19800, balance: 9800, status: 'Overdue' },
  { id: 'INV-20845', customer: 'Helios Foods', issued: '2026-12-08', due: '2027-01-07', amount: 62400, balance: 62400, status: 'Sent' },
  { id: 'INV-20846', customer: 'Cedar Ridge Mining', issued: '2026-11-15', due: '2026-12-15', amount: 9650, balance: 2650, status: 'Partially paid' },
  { id: 'INV-20847', customer: 'Harbor Foods', issued: '2026-12-10', due: '2027-01-09', amount: 21300, balance: 0, status: 'Paid' },
];

export const PURCHASE_ORDERS: PurchaseOrder[] = [
  { id: 'PO-30842', supplier: 'Vulcan Castings', date: '2026-12-16', expected: '2026-12-27', items: 4, total: 38400, status: 'Approved', owner: 'Diego Alvarez' },
  { id: 'PO-30841', supplier: 'Meridian Steelworks', date: '2026-12-15', expected: '2026-12-22', items: 2, total: 22750, status: 'Sent to supplier', owner: 'Diego Alvarez' },
  { id: 'PO-30840', supplier: 'Precision Seals Co.', date: '2026-12-14', expected: '2026-12-21', items: 5, total: 8620, status: 'Partially received', owner: 'Aarav Mehta' },
  { id: 'PO-30839', supplier: 'Kinetix Motion', date: '2026-12-12', expected: '2026-12-20', items: 3, total: 16100, status: 'Received', owner: 'Diego Alvarez' },
  { id: 'PO-30838', supplier: 'Vulcan Castings', date: '2026-12-11', expected: '2026-12-19', items: 2, total: 19600, status: 'Closed', owner: 'Diego Alvarez' },
  { id: 'PO-30837', supplier: 'Sensora Electronics', date: '2026-12-10', expected: '2026-12-24', items: 2, total: 11400, status: 'Submitted', owner: 'Aarav Mehta' },
  { id: 'PO-30836', supplier: 'Meridian Steelworks', date: '2026-12-09', expected: '2026-12-18', items: 3, total: 29320, status: 'Draft', owner: 'Diego Alvarez' },
];

export const SUPPLIERS: Supplier[] = [
  { id: 'SUP-201', name: 'Vulcan Castings', contact: 'Ravi Deshmukh', email: 'ravi@vulcan.demo', category: 'Castings & housings', terms: 'Net 30', rating: 4.8, spend: 184200, status: 'Active' },
  { id: 'SUP-202', name: 'Meridian Steelworks', contact: 'Claire Dubois', email: 'claire@meridian.demo', category: 'Stainless steel', terms: 'Net 45', rating: 4.6, spend: 142800, status: 'Active' },
  { id: 'SUP-203', name: 'Precision Seals Co.', contact: 'Kenji Mori', email: 'kenji@preseals.demo', category: 'Seals & gaskets', terms: 'Net 15', rating: 4.4, spend: 48600, status: 'Active' },
  { id: 'SUP-204', name: 'Kinetix Motion', contact: 'Amelia Brooks', email: 'amelia@kinetix.demo', category: 'Motors & drives', terms: 'Net 30', rating: 4.2, spend: 96400, status: 'Active' },
  { id: 'SUP-205', name: 'Sensora Electronics', contact: 'Wei Zhang', email: 'wei@sensora.demo', category: 'Sensors & PCBs', terms: 'Net 30', rating: 3.7, spend: 72800, status: 'Under review' },
  { id: 'SUP-206', name: 'Apex Packaging', contact: 'Laura Kim', email: 'laura@apexpack.demo', category: 'Packaging', terms: 'Net 15', rating: 4.1, spend: 21300, status: 'Paused' },
];

export const ACTIVITIES: ActivityItem[] = [
  { id: 'AC-1', actor: 'Sofia Ramirez', action: 'moved', target: 'Harbor Foods to Processing', time: '8 min ago', type: 'sales' },
  { id: 'AC-2', actor: 'Nexora AI', action: 'drafted', target: 'replenishment request for 3 SKUs', time: '24 min ago', type: 'ai' },
  { id: 'AC-3', actor: 'Diego Alvarez', action: 'approved', target: 'PO-30842 · Vulcan Castings', time: '41 min ago', type: 'inventory' },
  { id: 'AC-4', actor: 'Naomi Okafor', action: 'reconciled', target: 'December bank statement', time: '1 hr ago', type: 'finance' },
  { id: 'AC-5', actor: 'Hana Sato', action: 'approved', target: 'leave request from Hana Sato', time: '2 hrs ago', type: 'people' },
  { id: 'AC-6', actor: 'Priya Nair', action: 'completed', target: 'Production order MO-2214', time: '3 hrs ago', type: 'inventory' },
];

export const APPROVALS: ApprovalItem[] = [
  { id: 'AP-1', title: 'Purchase requisition · 3 low-stock SKUs', requester: 'Diego Alvarez', meta: 'Procurement · awaiting approval', amount: '$42,840', type: 'purchase' },
  { id: 'AP-2', title: 'Annual leave · 3 days', requester: 'Sofia Ramirez', meta: '22–24 Dec 2026 · 3 days', type: 'leave' },
  { id: 'AP-3', title: 'Freight expense · Q4 expedited shipment', requester: 'Aarav Mehta', meta: 'Finance · expense claim', amount: '$3,260', type: 'expense' },
];

export const BIRTHDAYS = [
  { name: 'Priya Nair', role: 'Plant Manager', date: 'Today', initials: 'PN', color: '#4f46e5' },
  { name: 'Diego Alvarez', role: 'Supply Chain Analyst', date: 'Tomorrow', initials: 'DA', color: '#0e7490' },
  { name: 'Mei Lin', role: 'Payroll Specialist', date: '20 Dec', initials: 'ML', color: '#b45309' },
];

export const NOTIFICATIONS: NotificationItem[] = [
  { id: 'NT-1', title: 'Three SKUs just dropped below reorder level', body: 'Gate Valve GT-200, Pressure Transmitter PT-100 and Flow Sensor FL-300 need attention before the weekend dispatch.', category: 'Inventory', time: '6 min ago', read: false, href: '/inventory?filter=low-stock' },
  { id: 'NT-2', title: 'PO-30842 is ready for approval', body: 'Vulcan Castings · $38,400 · expected delivery 27 December.', category: 'Procurement', time: '32 min ago', read: false, href: '/procurement' },
  { id: 'NT-3', title: 'Nexora AI drafted a replenishment request', body: 'The copilot prepared a purchase requisition for three low-stock products. Your approval is required.', category: 'AI Assistant', time: '38 min ago', read: false, href: '/ai' },
  { id: 'NT-4', title: 'Invoice INV-20844 is now overdue', body: 'Kestrel Pharma has an outstanding balance of $9,800, due 5 December.', category: 'Finance', time: '2 hrs ago', read: false, href: '/finance?view=invoices' },
  { id: 'NT-5', title: 'New leave request from Liam O’Connor', body: 'Sick leave · 18 December 2026 · 1 day.', category: 'HR', time: '3 hrs ago', read: true, href: '/hr?view=leave' },
  { id: 'NT-6', title: 'Production order MO-2214 completed', body: '320 units of Centrifugal Pump CX-450 moved to finished goods.', category: 'Manufacturing', time: '4 hrs ago', read: true, href: '/manufacturing' },
  { id: 'NT-7', title: 'Harbor Foods accepted quote QT-1042', body: 'Sofia Ramirez converted the opportunity into an order worth $28,450.', category: 'Sales', time: 'Yesterday', read: true, href: '/sales' },
  { id: 'NT-8', title: 'Scheduled maintenance due for CNC-07', body: 'Preventive maintenance is due on 21 December at the Portland plant.', category: 'System', time: 'Yesterday', read: true, href: '/assets' },
];

export const REPORTS: ReportDefinition[] = [
  { id: 'RPT-01', title: 'Revenue & profitability', description: 'Revenue, gross margin and net profit across periods, entities and product lines.', category: 'Finance', updated: 'Live', accent: '#4f46e5' },
  { id: 'RPT-02', title: 'Sales performance', description: 'Orders, conversion, average deal size and performance by account executive.', category: 'Sales', updated: 'Updated today', accent: '#7c83f5' },
  { id: 'RPT-03', title: 'Inventory valuation', description: 'Stock on hand, reserved quantities and valuation by warehouse and category.', category: 'Operations', updated: 'Updated 1 hr ago', accent: '#c9f26b' },
  { id: 'RPT-04', title: 'Stock movement ledger', description: 'Every inbound, outbound, transfer and adjustment with reference and owner.', category: 'Operations', updated: 'Live', accent: '#f2b866' },
  { id: 'RPT-05', title: 'Procurement & supplier scorecard', description: 'Spend, on-time delivery, quality and responsiveness by supplier.', category: 'Operations', updated: 'Updated yesterday', accent: '#67c7b1' },
  { id: 'RPT-06', title: 'Expense analysis', description: 'Cash and accrued spend by category, department and cost centre.', category: 'Finance', updated: 'Updated today', accent: '#f28b6b' },
  { id: 'RPT-07', title: 'Workforce attendance', description: 'Daily attendance, late arrivals, absence trends and leave utilisation.', category: 'People', updated: 'Live', accent: '#4f46e5' },
  { id: 'RPT-08', title: 'Payroll summary', description: 'Gross, deductions, net pay and cost by department for each pay run.', category: 'People', updated: 'Restricted', accent: '#7c83f5' },
  { id: 'RPT-09', title: 'Production efficiency', description: 'Planned versus produced quantities, scrap and work-centre utilisation.', category: 'Operations', updated: 'Updated today', accent: '#c9f26b' },
];

export const RECENT_SEARCHES = ['low stock', 'Harbor Foods', 'PO-30842', 'Sofia Ramirez'];

export function buildSearchIndex(): SearchResult[] {
  const employees = EMPLOYEES.map((e) => ({ id: e.id, group: 'Employees' as const, title: e.name, subtitle: `${e.designation} · ${e.department}`, href: '/hr?view=employees' }));
  const products = PRODUCTS.map((p) => ({ id: p.id, group: 'Products' as const, title: p.name, subtitle: `${p.sku} · ${p.stock} ${p.unit} on hand`, href: '/inventory?view=products' }));
  const customers = CUSTOMERS.map((c) => ({ id: c.id, group: 'Customers' as const, title: c.company, subtitle: `${c.name} · ${c.city}`, href: '/crm?view=contacts' }));
  const suppliers = SUPPLIERS.map((s) => ({ id: s.id, group: 'Suppliers' as const, title: s.name, subtitle: `${s.category} · ${s.terms}`, href: '/procurement' }));
  const orders = SALES_ORDERS.map((o) => ({ id: o.id, group: 'Orders' as const, title: o.id, subtitle: `${o.company} · ${o.status}`, href: '/sales' }));
  const invoices = INVOICES.map((i) => ({ id: i.id, group: 'Invoices' as const, title: i.id, subtitle: `${i.customer} · ${i.status}`, href: '/finance?view=invoices' }));
  const assets = [
    { id: 'AST-041', group: 'Assets' as const, title: 'CNC Machining Center CNC-07', subtitle: 'Portland Plant · Operational', href: '/assets' },
    { id: 'AST-042', group: 'Assets' as const, title: 'Hydraulic Press HP-220', subtitle: 'Portland Plant · Maintenance due', href: '/assets' },
    { id: 'AST-043', group: 'Assets' as const, title: 'Forklift Fleet FL-12', subtitle: 'Austin Hub · Operational', href: '/assets' },
  ];
  const all = [...employees, ...products, ...customers, ...suppliers, ...orders, ...invoices, ...assets];
  return [...all, ...PURCHASE_ORDERS.map((po) => ({ id: po.id, group: 'Orders' as const, title: po.id, subtitle: `${po.supplier} · ${po.status}`, href: '/procurement' }))];
}
