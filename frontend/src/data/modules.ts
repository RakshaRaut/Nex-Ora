/**
 * Additional demo datasets for the operational modules. These are read by the
 * module pages in demo mode; the NestJS API replaces them when
 * VITE_USE_DEMO_DATA=false.
 */

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  city: string;
  manager: string;
  locations: number;
  skus: number;
  units: number;
  value: number;
  capacity: number;
  status: 'Active' | 'Under review';
}

export const WAREHOUSES: Warehouse[] = [
  { id: 'WH-01', name: 'Portland Main', code: 'PDX', city: 'Portland, OR', manager: 'Priya Nair', locations: 48, skus: 7, units: 2751, value: 612400, capacity: 74, status: 'Active' },
  { id: 'WH-02', name: 'Austin Hub', code: 'AUS', city: 'Austin, TX', manager: 'Diego Alvarez', locations: 22, skus: 4, units: 492, value: 198700, capacity: 41, status: 'Active' },
  { id: 'WH-03', name: 'Reno Overflow', code: 'RNO', city: 'Reno, NV', manager: 'Unassigned', locations: 12, skus: 0, units: 0, value: 0, capacity: 8, status: 'Under review' },
];

export const WAREHOUSE_LOCATIONS = [
  { code: 'A-01', zone: 'Receiving', type: 'Staging', occupancy: 62 },
  { code: 'A-04', zone: 'Pumps', type: 'Pallet rack', occupancy: 88 },
  { code: 'B-02', zone: 'Valves', type: 'Shelving', occupancy: 71 },
  { code: 'B-07', zone: 'Sensors', type: 'Bin shelving', occupancy: 54 },
  { code: 'C-03', zone: 'Fittings', type: 'Bulk floor', occupancy: 93 },
  { code: 'C-09', zone: 'Shipping', type: 'Staging', occupancy: 37 },
];

export type TransferStatus = 'Requested' | 'Approved' | 'In transit' | 'Received';

export interface StockTransfer {
  id: string;
  from: string;
  to: string;
  product: string;
  sku: string;
  units: number;
  status: TransferStatus;
  requestedBy: string;
  date: string;
  eta: string;
}

export const TRANSFERS: StockTransfer[] = [
  { id: 'TR-5091', from: 'Portland Main', to: 'Austin Hub', product: 'Centrifugal Pump CX-220', sku: 'PMP-CX-220', units: 24, status: 'In transit', requestedBy: 'Diego Alvarez', date: '2026-12-15', eta: '2026-12-19' },
  { id: 'TR-5090', from: 'Portland Main', to: 'Austin Hub', product: 'Gate Valve GT-200', sku: 'VLV-GT-200', units: 40, status: 'Approved', requestedBy: 'Priya Nair', date: '2026-12-16', eta: '2026-12-21' },
  { id: 'TR-5089', from: 'Austin Hub', to: 'Portland Main', product: 'Pressure Transmitter PT-100', sku: 'SNR-PT-100', units: 16, status: 'Requested', requestedBy: 'Diego Alvarez', date: '2026-12-17', eta: '2026-12-23' },
  { id: 'TR-5088', from: 'Portland Main', to: 'Reno Overflow', product: 'Stainless Elbow 50mm', sku: 'FTG-SS-050', units: 200, status: 'Received', requestedBy: 'Diego Alvarez', date: '2026-12-08', eta: '2026-12-12' },
  { id: 'TR-5087', from: 'Austin Hub', to: 'Portland Main', product: 'Flow Sensor FL-300', sku: 'SNR-FL-300', units: 8, status: 'Received', requestedBy: 'Priya Nair', date: '2026-12-05', eta: '2026-12-09' },
];

export type MovementType = 'In' | 'Out' | 'Transfer' | 'Adjustment' | 'Return';

export interface StockMovement {
  id: string;
  date: string;
  product: string;
  sku: string;
  type: MovementType;
  qty: number;
  warehouse: string;
  reference: string;
  user: string;
}

export const STOCK_MOVEMENTS: StockMovement[] = [
  { id: 'MV-88412', date: '2026-12-17', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', type: 'Out', qty: -12, warehouse: 'Portland Main', reference: 'SO-10482', user: 'Sofia Ramirez' },
  { id: 'MV-88411', date: '2026-12-17', product: 'Gate Valve GT-200', sku: 'VLV-GT-200', type: 'Out', qty: -18, warehouse: 'Portland Main', reference: 'SO-10478', user: 'Zara Hussain' },
  { id: 'MV-88410', date: '2026-12-16', product: 'Flow Sensor FL-300', sku: 'SNR-FL-300', type: 'In', qty: 30, warehouse: 'Austin Hub', reference: 'GRN-2041 · PO-30839', user: 'Diego Alvarez' },
  { id: 'MV-88409', date: '2026-12-16', product: 'Centrifugal Pump CX-220', sku: 'PMP-CX-220', type: 'Transfer', qty: -24, warehouse: 'Portland Main', reference: 'TR-5091', user: 'Priya Nair' },
  { id: 'MV-88408', date: '2026-12-15', product: 'Pressure Transmitter PT-100', sku: 'SNR-PT-100', type: 'Adjustment', qty: -3, warehouse: 'Austin Hub', reference: 'Cycle count ADJ-118', user: 'Diego Alvarez' },
  { id: 'MV-88407', date: '2026-12-15', product: 'Butterfly Valve BF-150', sku: 'VLV-BF-150', type: 'Out', qty: -20, warehouse: 'Portland Main', reference: 'SO-10480', user: 'Sofia Ramirez' },
  { id: 'MV-88406', date: '2026-12-14', product: 'Stainless Elbow 50mm', sku: 'FTG-SS-050', type: 'In', qty: 500, warehouse: 'Portland Main', reference: 'GRN-2039 · PO-30840', user: 'Aarav Mehta' },
  { id: 'MV-88405', date: '2026-12-14', product: 'Dosing Pump DG-600', sku: 'PMP-DG-600', type: 'Return', qty: 2, warehouse: 'Portland Main', reference: 'RTN-1042', user: 'Priya Nair' },
  { id: 'MV-88404', date: '2026-12-12', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', type: 'In', qty: 60, warehouse: 'Portland Main', reference: 'GRN-2038 · PO-30838', user: 'Diego Alvarez' },
  { id: 'MV-88403', date: '2026-12-11', product: 'Temperature Probe TM-210', sku: 'SNR-TM-210', type: 'Out', qty: -40, warehouse: 'Austin Hub', reference: 'SO-10476', user: 'Marcus Chen' },
];

export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined' | 'Expired';

export interface Quotation {
  id: string;
  company: string;
  customer: string;
  date: string;
  validUntil: string;
  items: number;
  total: number;
  status: QuotationStatus;
  owner: string;
}

export const QUOTATIONS: Quotation[] = [
  { id: 'QT-1042', company: 'Harbor Foods', customer: 'Olivia Chen', date: '2026-12-09', validUntil: '2027-01-08', items: 6, total: 28450, status: 'Accepted', owner: 'Sofia Ramirez' },
  { id: 'QT-1043', company: 'Helios Foods', customer: 'Isabella Rossi', date: '2026-12-11', validUntil: '2027-01-10', items: 11, total: 62400, status: 'Sent', owner: 'Zara Hussain' },
  { id: 'QT-1044', company: 'Kestrel Pharma', customer: 'Arjun Kapoor', date: '2026-12-12', validUntil: '2027-01-11', items: 4, total: 19800, status: 'Sent', owner: 'Marcus Chen' },
  { id: 'QT-1045', company: 'Nordvik Marine', customer: 'Freya Larsen', date: '2026-12-13', validUntil: '2027-01-12', items: 9, total: 51700, status: 'Draft', owner: 'Sofia Ramirez' },
  { id: 'QT-1041', company: 'Cedar Ridge Mining', customer: 'David Osei', date: '2026-11-28', validUntil: '2026-12-28', items: 2, total: 9650, status: 'Accepted', owner: 'Sofia Ramirez' },
  { id: 'QT-1040', company: 'Brightline Energy', customer: 'Daniel Foster', date: '2026-11-20', validUntil: '2026-12-20', items: 5, total: 48000, status: 'Declined', owner: 'Sofia Ramirez' },
];

export type RequisitionStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';

export interface Requisition {
  id: string;
  title: string;
  requester: string;
  department: string;
  items: number;
  value: number;
  status: RequisitionStatus;
  date: string;
  neededBy: string;
}

export const REQUISITIONS: Requisition[] = [
  { id: 'REQ-2048', title: 'Replenishment · 5 low-stock SKUs', requester: 'Nexora AI', department: 'Procurement', items: 5, value: 42840, status: 'Draft', date: '2026-12-17', neededBy: '2026-12-27' },
  { id: 'REQ-2047', title: 'Q1 castings buffer stock', requester: 'Priya Nair', department: 'Production', items: 4, value: 38400, status: 'Submitted', date: '2026-12-16', neededBy: '2027-01-10' },
  { id: 'REQ-2046', title: 'Sensor line replenishment', requester: 'Diego Alvarez', department: 'Procurement', items: 3, value: 11400, status: 'Approved', date: '2026-12-12', neededBy: '2026-12-24' },
  { id: 'REQ-2045', title: 'Packaging refresh · export line', requester: 'Aarav Mehta', department: 'Operations', items: 2, value: 5200, status: 'Submitted', date: '2026-12-11', neededBy: '2027-01-05' },
  { id: 'REQ-2044', title: 'Workshop consumables', requester: 'Priya Nair', department: 'Production', items: 6, value: 3180, status: 'Rejected', date: '2026-12-08', neededBy: '2026-12-20' },
  { id: 'REQ-2043', title: 'Safety stock · bearings', requester: 'Diego Alvarez', department: 'Procurement', items: 3, value: 7460, status: 'Approved', date: '2026-12-05', neededBy: '2026-12-18' },
];

export type ExpenseStatus = 'Pending' | 'Approved' | 'Paid' | 'Rejected';

export interface Expense {
  id: string;
  description: string;
  category: string;
  department: string;
  submittedBy: string;
  date: string;
  amount: number;
  status: ExpenseStatus;
}

export const EXPENSES: Expense[] = [
  { id: 'EXP-3312', description: 'Q4 expedited freight · West Coast', category: 'Freight & logistics', department: 'Operations', submittedBy: 'Aarav Mehta', date: '2026-12-16', amount: 3260, status: 'Pending' },
  { id: 'EXP-3311', description: 'CNC spindle replacement', category: 'Maintenance', department: 'Production', submittedBy: 'Priya Nair', date: '2026-12-15', amount: 4820, status: 'Approved' },
  { id: 'EXP-3310', description: 'Raw steel · December batch', category: 'Direct materials', department: 'Production', submittedBy: 'Diego Alvarez', date: '2026-12-14', amount: 18400, status: 'Paid' },
  { id: 'EXP-3309', description: 'Cloud & software subscriptions', category: 'Software & facilities', department: 'Operations', submittedBy: 'Aarav Mehta', date: '2026-12-12', amount: 2180, status: 'Paid' },
  { id: 'EXP-3308', description: 'Subcontract machining · FL-300', category: 'Subcontracting', department: 'Production', submittedBy: 'Priya Nair', date: '2026-12-10', amount: 6200, status: 'Approved' },
  { id: 'EXP-3307', description: 'Trade show booth · Gulf Coast', category: 'Marketing', department: 'Sales', submittedBy: 'Marcus Chen', date: '2026-12-08', amount: 5400, status: 'Rejected' },
  { id: 'EXP-3306', description: 'December payroll accrual', category: 'Payroll', department: 'Finance', submittedBy: 'Naomi Okafor', date: '2026-12-05', amount: 18800, status: 'Paid' },
  { id: 'EXP-3305', description: 'Warehouse rack inspection', category: 'Maintenance', department: 'Operations', submittedBy: 'Diego Alvarez', date: '2026-12-03', amount: 1240, status: 'Paid' },
];

export interface LedgerAccount {
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  debit: number;
  credit: number;
}

export const TRIAL_BALANCE: LedgerAccount[] = [
  { code: '1000', name: 'Cash & cash equivalents', type: 'Asset', debit: 486300, credit: 0 },
  { code: '1100', name: 'Accounts receivable', type: 'Asset', debit: 91250, credit: 0 },
  { code: '1200', name: 'Inventory', type: 'Asset', debit: 892400, credit: 0 },
  { code: '1500', name: 'Property, plant & equipment', type: 'Asset', debit: 1240000, credit: 0 },
  { code: '1590', name: 'Accumulated depreciation', type: 'Asset', debit: 0, credit: 312400 },
  { code: '2000', name: 'Accounts payable', type: 'Liability', debit: 0, credit: 146200 },
  { code: '2100', name: 'Accrued payroll', type: 'Liability', debit: 0, credit: 18800 },
  { code: '2200', name: 'Sales tax payable', type: 'Liability', debit: 0, credit: 22400 },
  { code: '3000', name: 'Owner equity', type: 'Equity', debit: 0, credit: 1600000 },
  { code: '3100', name: 'Retained earnings', type: 'Equity', debit: 0, credit: 109850 },
  { code: '4000', name: 'Product revenue', type: 'Revenue', debit: 0, credit: 1284500 },
  { code: '5000', name: 'Cost of goods sold', type: 'Expense', debit: 623800, credit: 0 },
  { code: '6000', name: 'Operating expenses', type: 'Expense', debit: 160400, credit: 0 },
];

export interface JournalEntry {
  id: string;
  date: string;
  reference: string;
  narration: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  status: 'Posted' | 'Reversed';
}

export const JOURNAL_ENTRIES: JournalEntry[] = [
  { id: 'JE-90218', date: '2026-12-17', reference: 'SO-10482', narration: 'Sales invoice · Harbor Foods', debitAccount: '1100 Accounts receivable', creditAccount: '4000 Product revenue', amount: 28450, status: 'Posted' },
  { id: 'JE-90217', date: '2026-12-16', reference: 'GRN-2041 · PO-30839', narration: 'Goods receipt · Kinetix Motion', debitAccount: '1200 Inventory', creditAccount: '2000 Accounts payable', amount: 16100, status: 'Posted' },
  { id: 'JE-90216', date: '2026-12-16', reference: 'PAY-7731', narration: 'Customer payment · Nordvik Marine', debitAccount: '1000 Cash & cash equivalents', creditAccount: '1100 Accounts receivable', amount: 46750, status: 'Posted' },
  { id: 'JE-90215', date: '2026-12-15', reference: 'MO-2214', narration: 'Material consumption · production order', debitAccount: '5000 Cost of goods sold', creditAccount: '1200 Inventory', amount: 18240, status: 'Posted' },
  { id: 'JE-90214', date: '2026-12-14', reference: 'EXP-3310', narration: 'Raw steel purchase', debitAccount: '5000 Cost of goods sold', creditAccount: '1000 Cash & cash equivalents', amount: 18400, status: 'Posted' },
  { id: 'JE-90213', date: '2026-12-12', reference: 'JE-90213-R', narration: 'Reversal of duplicate freight posting', debitAccount: '2000 Accounts payable', creditAccount: '6000 Operating expenses', amount: 1400, status: 'Reversed' },
];

export interface BillOfMaterials {
  id: string;
  product: string;
  sku: string;
  version: string;
  outputQty: number;
  unitCost: number;
  materials: { name: string; qty: number; unit: string; cost: number }[];
  active: boolean;
}

export const BOMS: BillOfMaterials[] = [
  {
    id: 'BOM-104', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', version: 'v3.2', outputQty: 1, unitCost: 840,
    materials: [
      { name: 'Cast pump housing', qty: 1, unit: 'pcs', cost: 310 },
      { name: 'Stainless impeller', qty: 1, unit: 'pcs', cost: 240 },
      { name: 'Mechanical seal kit', qty: 1, unit: 'set', cost: 95 },
      { name: 'Motor 7.5kW', qty: 1, unit: 'pcs', cost: 150 },
      { name: 'Fasteners & packaging', qty: 1, unit: 'set', cost: 45 },
    ],
    active: true,
  },
  {
    id: 'BOM-108', product: 'Centrifugal Pump CX-220', sku: 'PMP-CX-220', version: 'v2.0', outputQty: 1, unitCost: 520,
    materials: [
      { name: 'Cast pump housing', qty: 1, unit: 'pcs', cost: 190 },
      { name: 'Stainless impeller', qty: 1, unit: 'pcs', cost: 152 },
      { name: 'Mechanical seal kit', qty: 1, unit: 'set', cost: 78 },
      { name: 'Motor 3kW', qty: 1, unit: 'pcs', cost: 68 },
      { name: 'Fasteners & packaging', qty: 1, unit: 'set', cost: 32 },
    ],
    active: true,
  },
  {
    id: 'BOM-112', product: 'Dosing Pump DG-600', sku: 'PMP-DG-600', version: 'v1.4', outputQty: 1, unitCost: 690,
    materials: [
      { name: 'PVDF pump head', qty: 1, unit: 'pcs', cost: 280 },
      { name: 'Diaphragm assembly', qty: 1, unit: 'set', cost: 190 },
      { name: 'Stepper drive board', qty: 1, unit: 'pcs', cost: 160 },
      { name: 'Enclosure & seals', qty: 1, unit: 'set', cost: 60 },
    ],
    active: true,
  },
  {
    id: 'BOM-115', product: 'Gate Valve GT-200', sku: 'VLV-GT-200', version: 'v1.1', outputQty: 1, unitCost: 210,
    materials: [
      { name: 'Cast iron body', qty: 1, unit: 'pcs', cost: 110 },
      { name: 'Gate & stem assembly', qty: 1, unit: 'set', cost: 62 },
      { name: 'Flange gaskets', qty: 2, unit: 'pcs', cost: 16 },
      { name: 'Paint & packaging', qty: 1, unit: 'set', cost: 22 },
    ],
    active: true,
  },
];

export type ProductionStatus = 'Draft' | 'Confirmed' | 'Materials reserved' | 'In production' | 'Quality check' | 'Completed';

export interface ProductionOrder {
  id: string;
  product: string;
  sku: string;
  bom: string;
  quantity: number;
  produced: number;
  defects: number;
  workCenter: string;
  start: string;
  due: string;
  status: ProductionStatus;
  priority: 'High' | 'Normal' | 'Low';
}

export const PRODUCTION_ORDERS: ProductionOrder[] = [
  { id: 'MO-2218', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', bom: 'BOM-104', quantity: 120, produced: 0, defects: 0, workCenter: 'Assembly Line A', start: '2026-12-19', due: '2026-12-27', status: 'Confirmed', priority: 'High' },
  { id: 'MO-2217', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', bom: 'BOM-104', quantity: 80, produced: 72, defects: 2, workCenter: 'Assembly Line A', start: '2026-12-12', due: '2026-12-18', status: 'Quality check', priority: 'Normal' },
  { id: 'MO-2216', product: 'Dosing Pump DG-600', sku: 'PMP-DG-600', bom: 'BOM-112', quantity: 40, produced: 18, defects: 1, workCenter: 'Assembly Line B', start: '2026-12-14', due: '2026-12-21', status: 'In production', priority: 'High' },
  { id: 'MO-2215', product: 'Gate Valve GT-200', sku: 'VLV-GT-200', bom: 'BOM-115', quantity: 200, produced: 0, defects: 0, workCenter: 'Machining Cell 1', start: '2026-12-20', due: '2027-01-06', status: 'Materials reserved', priority: 'Normal' },
  { id: 'MO-2214', product: 'Centrifugal Pump CX-450', sku: 'PMP-CX-450', bom: 'BOM-104', quantity: 320, produced: 320, defects: 4, workCenter: 'Assembly Line A', start: '2026-12-01', due: '2026-12-15', status: 'Completed', priority: 'Normal' },
  { id: 'MO-2213', product: 'Centrifugal Pump CX-220', sku: 'PMP-CX-220', bom: 'BOM-108', quantity: 60, produced: 0, defects: 0, workCenter: 'Assembly Line B', start: '2026-12-22', due: '2027-01-08', status: 'Draft', priority: 'Low' },
];

export const WORK_CENTERS = [
  { id: 'WC-01', name: 'Assembly Line A', plant: 'Portland', capacity: 180, load: 156, utilization: 87, status: 'Active' },
  { id: 'WC-02', name: 'Assembly Line B', plant: 'Portland', capacity: 120, load: 78, utilization: 65, status: 'Active' },
  { id: 'WC-03', name: 'Machining Cell 1', plant: 'Portland', capacity: 240, load: 228, utilization: 95, status: 'Active' },
  { id: 'WC-04', name: 'Test & calibration', plant: 'Portland', capacity: 100, load: 54, utilization: 54, status: 'Active' },
];

export const QUALITY_INSPECTIONS = [
  { id: 'QI-884', order: 'MO-2217', product: 'Centrifugal Pump CX-450', inspected: 72, passed: 70, failed: 2, inspector: 'Noah Williams', date: '2026-12-17', status: 'In progress' },
  { id: 'QI-883', order: 'MO-2214', product: 'Centrifugal Pump CX-450', inspected: 320, passed: 316, failed: 4, inspector: 'Noah Williams', date: '2026-12-15', status: 'Completed' },
  { id: 'QI-882', order: 'MO-2212', product: 'Gate Valve GT-200', inspected: 150, passed: 148, failed: 2, inspector: 'Priya Nair', date: '2026-12-11', status: 'Completed' },
];

export type AssetStatus = 'Operational' | 'Maintenance due' | 'In maintenance' | 'Retired';

export interface Asset {
  id: string;
  name: string;
  category: string;
  location: string;
  assignedTo: string;
  serial: string;
  purchased: string;
  value: number;
  warrantyUntil: string;
  nextService: string;
  health: number;
  status: AssetStatus;
}

export const ASSETS: Asset[] = [
  { id: 'AST-041', name: 'CNC Machining Center CNC-07', category: 'Production equipment', location: 'Portland Plant', assignedTo: 'Priya Nair', serial: 'CNC-07-4421', purchased: '2022-04-12', value: 284000, warrantyUntil: '2027-04-12', nextService: '2026-12-21', health: 86, status: 'Maintenance due' },
  { id: 'AST-042', name: 'Hydraulic Press HP-220', category: 'Production equipment', location: 'Portland Plant', assignedTo: 'Ethan Walker', serial: 'HP220-1180', purchased: '2021-09-30', value: 142000, warrantyUntil: '2026-09-30', nextService: '2026-12-19', health: 68, status: 'Maintenance due' },
  { id: 'AST-043', name: 'Forklift Fleet FL-12', category: 'Material handling', location: 'Austin Hub', assignedTo: 'Diego Alvarez', serial: 'FL12-0093', purchased: '2023-02-18', value: 38500, warrantyUntil: '2028-02-18', nextService: '2027-01-15', health: 94, status: 'Operational' },
  { id: 'AST-044', name: 'Coordinate Measuring Machine', category: 'Quality instruments', location: 'Portland Plant', assignedTo: 'Noah Williams', serial: 'CMM-3301', purchased: '2024-06-05', value: 96000, warrantyUntil: '2027-06-05', nextService: '2027-01-08', health: 97, status: 'Operational' },
  { id: 'AST-045', name: 'Air Compressor AC-500', category: 'Facilities', location: 'Portland Plant', assignedTo: 'Priya Nair', serial: 'AC500-2210', purchased: '2020-11-22', value: 54000, warrantyUntil: '2025-11-22', nextService: '2026-12-17', health: 52, status: 'In maintenance' },
  { id: 'AST-046', name: 'Test Bench TB-09', category: 'Quality instruments', location: 'Portland Plant', assignedTo: 'Noah Williams', serial: 'TB09-0712', purchased: '2023-08-14', value: 27800, warrantyUntil: '2028-08-14', nextService: '2027-02-02', health: 91, status: 'Operational' },
  { id: 'AST-047', name: 'Pallet Racking System A', category: 'Facilities', location: 'Austin Hub', assignedTo: 'Diego Alvarez', serial: 'RACK-A-04', purchased: '2019-03-10', value: 44000, warrantyUntil: '2024-03-10', nextService: '2027-03-10', health: 74, status: 'Operational' },
  { id: 'AST-038', name: 'Legacy Lathe L-12', category: 'Production equipment', location: 'Portland Plant', assignedTo: '—', serial: 'L12-0087', purchased: '2014-05-19', value: 12000, warrantyUntil: '2017-05-19', nextService: '—', health: 24, status: 'Retired' },
];

export const MAINTENANCE_SCHEDULE = [
  { id: 'MS-501', asset: 'CNC Machining Center CNC-07', type: 'Preventive', scheduled: '2026-12-21', technician: 'Noah Williams', status: 'Scheduled', notes: 'Quarterly spindle calibration and lubrication' },
  { id: 'MS-502', asset: 'Hydraulic Press HP-220', type: 'Corrective', scheduled: '2026-12-19', technician: 'Noah Williams', status: 'Scheduled', notes: 'Seal leak reported on main cylinder' },
  { id: 'MS-503', asset: 'Air Compressor AC-500', type: 'Corrective', scheduled: '2026-12-17', technician: 'External vendor', status: 'In progress', notes: 'Pressure drop investigation' },
  { id: 'MS-504', asset: 'Forklift Fleet FL-12', type: 'Inspection', scheduled: '2027-01-15', technician: 'Diego Alvarez', status: 'Scheduled', notes: 'Annual safety inspection' },
  { id: 'MS-499', asset: 'CNC Machining Center CNC-07', type: 'Preventive', scheduled: '2026-09-21', technician: 'Noah Williams', status: 'Completed', notes: 'Completed · 4.5 hrs downtime' },
];

export const MAINTENANCE_REQUEST = {
  asset: 'AST-041',
  title: 'Spindle vibration above threshold',
  description: 'Vibration readings on CNC-07 rose 18% during the second shift. Schedule an inspection before the MO-2218 run starts on 19 December.',
  priority: 'High' as const,
  requestedBy: 'Priya Nair',
};

export const TEAM_MEMBERS = [
  { id: 'USR-001', name: 'Aanya Kapoor', email: 'aanya@northstar.demo', role: 'Organization Admin', department: 'Operations', status: 'Active', lastActive: 'Now' },
  { id: 'USR-002', name: 'Aarav Mehta', email: 'aarav.mehta@northstar.demo', role: 'Manager', department: 'Operations', status: 'Active', lastActive: '12 min ago' },
  { id: 'USR-003', name: 'Naomi Okafor', email: 'naomi.okafor@northstar.demo', role: 'Accountant', department: 'Finance', status: 'Active', lastActive: '1 hr ago' },
  { id: 'USR-004', name: 'Marcus Chen', email: 'marcus.chen@northstar.demo', role: 'Sales Manager', department: 'Sales', status: 'Active', lastActive: '34 min ago' },
  { id: 'USR-005', name: 'Diego Alvarez', email: 'diego.alvarez@northstar.demo', role: 'Procurement Officer', department: 'Operations', status: 'Active', lastActive: '2 hrs ago' },
  { id: 'USR-006', name: 'Priya Nair', email: 'priya.nair@northstar.demo', role: 'Production Manager', department: 'Production', status: 'Active', lastActive: '5 min ago' },
  { id: 'USR-007', name: 'Hana Sato', email: 'hana.sato@northstar.demo', role: 'HR Manager', department: 'People', status: 'Active', lastActive: 'Yesterday' },
  { id: 'USR-008', name: 'Ethan Walker', email: 'ethan.walker@northstar.demo', role: 'Employee', department: 'Production', status: 'On leave', lastActive: '3 days ago' },
];

export const ROLE_MATRIX = [
  { role: 'Organization Admin', description: 'Full access to every module and setting', modules: ['HR', 'CRM', 'Inventory', 'Procurement', 'Sales', 'Finance', 'Manufacturing', 'Assets', 'AI', 'Settings'] },
  { role: 'Manager', description: 'Operational visibility, approvals and reports', modules: ['HR', 'CRM', 'Inventory', 'Procurement', 'Sales', 'Manufacturing', 'Reports'] },
  { role: 'HR Manager', description: 'People directory, attendance, leave and payroll', modules: ['HR', 'Reports'] },
  { role: 'Accountant', description: 'Invoices, expenses, ledger and financial reports', modules: ['Finance', 'Sales', 'Reports'] },
  { role: 'Sales Manager', description: 'Pipeline, quotations, orders and customers', modules: ['CRM', 'Sales', 'Reports'] },
  { role: 'Procurement Officer', description: 'Suppliers, requisitions and purchase orders', modules: ['Procurement', 'Inventory'] },
  { role: 'Warehouse Manager', description: 'Stock, transfers and warehouse operations', modules: ['Inventory', 'Warehouses', 'Assets'] },
  { role: 'Production Manager', description: 'BOMs, production orders and quality checks', modules: ['Manufacturing', 'Inventory'] },
  { role: 'Employee', description: 'Personal profile, attendance and leave requests', modules: ['HR'] },
];

export const AUDIT_TRAIL = [
  { id: 'AU-9941', actor: 'Aanya Kapoor', action: 'AI action approved', resource: 'REQ-2048 · purchase requisition', time: '09:42', ip: '10.20.4.18' },
  { id: 'AU-9940', actor: 'Diego Alvarez', action: 'Purchase order approved', resource: 'PO-30842 · Vulcan Castings', time: '09:21', ip: '10.20.4.31' },
  { id: 'AU-9939', actor: 'Naomi Okafor', action: 'Payment recorded', resource: 'PAY-7731 · INV-20843', time: '08:58', ip: '10.20.4.12' },
  { id: 'AU-9938', actor: 'Sofia Ramirez', action: 'Sales order updated', resource: 'SO-10482 · Processing', time: '08:46', ip: '10.20.4.27' },
  { id: 'AU-9937', actor: 'Hana Sato', action: 'Leave request approved', resource: 'LV-2039 · Hana Sato', time: 'Yesterday', ip: '10.20.4.44' },
  { id: 'AU-9936', actor: 'Priya Nair', action: 'Production order completed', resource: 'MO-2214', time: 'Yesterday', ip: '10.20.4.09' },
];

export const ACTIVE_SESSIONS = [
  { id: 'SES-1', device: 'Chrome on macOS', location: 'San Francisco, US', ip: '10.20.4.18', lastActive: 'Now', current: true },
  { id: 'SES-2', device: 'Nexora mobile · iOS', location: 'San Francisco, US', ip: '10.20.9.62', lastActive: '2 hrs ago', current: false },
  { id: 'SES-3', device: 'Edge on Windows', location: 'Portland, US', ip: '10.20.7.15', lastActive: 'Yesterday', current: false },
];
