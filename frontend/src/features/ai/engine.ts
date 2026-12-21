import { formatCurrency, uid } from '@/lib/utils';
import { LEAVE_REQUESTS, PRODUCTS, PURCHASE_ORDERS, SALES_ORDERS, SUPPLIERS } from '@/data/demo';
import type { AIToolName, AIBlock, AssistantReply } from './types';

/**
 * Provider-independent demo response engine. In production, POST /ai/chat
 * streams responses from the NestJS AI agent; no model keys live in the browser.
 */

const lowStock = PRODUCTS.filter((p) => p.status === 'Active' && p.stock < p.reorder);

function purchaseAction(): AIBlock {
  return {
    type: 'action',
    id: uid('act'),
    tool: 'create_purchase_requisition',
    title: 'Draft replenishment purchase requisition',
    description:
      'Create a draft requisition for the five low-stock SKUs and route it to Diego Alvarez for supplier confirmation.',
    fields: [
      { label: 'Requisition', value: 'REQ-2048 (draft)' },
      { label: 'Requested by', value: 'Aanya Kapoor' },
      { label: 'Suppliers', value: 'Vulcan Castings, Sensora Electronics' },
      { label: 'Line items', value: '5 SKUs · 220 units' },
      { label: 'Estimated value', value: '$42,840' },
      { label: 'Required by', value: '27 Dec 2026' },
    ],
    note: 'This is a preview. Nothing is sent to a supplier until you approve, and the backend re-checks your permissions before executing.',
    status: 'pending',
  };
}

function salesOrderAction(): AIBlock {
  return {
    type: 'action',
    id: uid('act'),
    tool: 'create_sales_order_draft',
    title: 'Create sales order draft',
    description: 'Prepare a draft order for Harbor Foods based on their latest accepted quotation and save it for review.',
    fields: [
      { label: 'Customer', value: 'Harbor Foods · Olivia Chen' },
      { label: 'Line items', value: '6 products · 48 units' },
      { label: 'Quotation', value: 'QT-1042 (accepted)' },
      { label: 'Estimated total', value: '$28,450' },
      { label: 'Requested delivery', value: '23 Dec 2026' },
      { label: 'Assigned to', value: 'Sofia Ramirez' },
    ],
    note: 'The draft does not reserve stock or notify the customer. Those steps happen only after approval and backend validation.',
    status: 'pending',
  };
}

function supplierRows() {
  return [...SUPPLIERS]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 5)
    .map((s) => [s.name, s.category, s.terms, s.rating.toFixed(1), formatCurrency(s.spend), s.status]);
}

export function inferTool(prompt: string): AIToolName {
  const q = prompt.toLowerCase();
  if (/(low stock|below reorder|reorder level|replenish|restock)/.test(q)) return 'get_low_stock_products';
  if (/(purchase order|purchase orders|\bpo\b|pending purchase)/.test(q)) return 'get_pending_purchase_orders';
  if (/(expense|spend|cost|burn)/.test(q)) return 'analyze_expenses';
  if (/(leave|time off|absence|employee.*pending)/.test(q)) return 'get_employee_leave_balance';
  if (/(supplier|vendor)/.test(q)) return 'get_supplier_information';
  if (/(sales order draft|draft.*order|create.*sales order)/.test(q)) return 'create_sales_order_draft';
  if (/(generate|business report|report)/.test(q)) return 'generate_business_report';
  if (/(inventory|stock level|warehouse stock)/.test(q)) return 'get_inventory_status';
  if (/(sales|revenue|profit|performance|sell|sold)/.test(q)) return 'get_sales_summary';
  return 'get_sales_summary';
}

export function toolLabel(tool: AIToolName): string {
  const labels: Record<AIToolName, string> = {
    get_sales_summary: 'Reading sales & revenue data',
    get_inventory_status: 'Checking inventory position',
    get_low_stock_products: 'Finding products below reorder level',
    get_pending_purchase_orders: 'Reviewing open purchase orders',
    get_employee_leave_balance: 'Reviewing leave requests and balances',
    create_purchase_requisition: 'Preparing a requisition preview',
    create_sales_order_draft: 'Preparing a sales order draft',
    generate_business_report: 'Assembling the business report',
    analyze_expenses: 'Analysing expense categories',
    get_supplier_information: 'Checking supplier scorecards',
    get_my_attendance_summary: 'Reading your attendance summary',
    get_my_leave_balance: 'Checking your leave balances',
    get_my_payroll: 'Reading your payroll information',
    get_my_tasks: 'Reviewing your assigned tasks',
    summarize_announcements: 'Summarising company announcements',
    search_company_documents: 'Searching authorised company documents',
    explain_hr_policy: 'Looking up HR policy guidance',
    prepare_leave_request: 'Preparing your leave request draft',
    create_task_comment: 'Preparing your task comment',
    generate_attendance_report: 'Generating your attendance report',
    generate_activity_summary: 'Summarising your recent activity',
  };
  return labels[tool];
}

export function suggestedPromptsFor(tool: AIToolName): string[] {
  const map: Record<AIToolName, string[]> = {
    get_sales_summary: ['Compare this month’s expenses with last month', 'Summarize pending purchase orders', 'Which products are below reorder level?'],
    get_inventory_status: ['Which products are below reorder level?', 'Summarize pending purchase orders', 'Show this month’s revenue'],
    get_low_stock_products: ['Analyze our sales performance', 'Summarize pending purchase orders', 'Compare this month’s expenses with last month'],
    get_pending_purchase_orders: ['Which products are below reorder level?', 'Show top suppliers by rating', 'Compare this month’s expenses with last month'],
    get_employee_leave_balance: ['Show this month’s revenue', 'Which products are below reorder level?', 'Draft a replenishment request'],
    create_purchase_requisition: ['Summarize pending purchase orders', 'Which products are below reorder level?', 'Show staff with pending leave requests'],
    create_sales_order_draft: ['Analyze our sales performance', 'Show this month’s revenue', 'Summarize pending purchase orders'],
    generate_business_report: ['Analyze our sales performance', 'Compare this month’s expenses with last month', 'Which products are below reorder level?'],
    analyze_expenses: ['Show this month’s revenue', 'Summarize pending purchase orders', 'Generate a business report'],
    get_supplier_information: ['Summarize pending purchase orders', 'Which products are below reorder level?', 'Draft a replenishment request'],
    get_my_attendance_summary: ['Summarize my attendance this month', 'Show my pending tasks', 'What is my leave balance?'],
    get_my_leave_balance: ['Show my pending tasks', 'When is my next payroll date?', 'Show upcoming company holidays'],
    get_my_payroll: ['What is my leave balance?', 'Summarize my attendance this month', 'Show upcoming company holidays'],
    get_my_tasks: ['Show my pending tasks', 'Summarize my attendance this month', 'Summarize my recent announcements'],
    summarize_announcements: ['Show upcoming company holidays', 'Show my pending tasks', 'What is my leave balance?'],
    search_company_documents: ['Summarize my recent announcements', 'What is my leave balance?', 'Show my pending tasks'],
    explain_hr_policy: ['How do I apply for leave?', 'What is my leave balance?', 'When is my next payroll date?'],
    prepare_leave_request: ['What is my leave balance?', 'Show my pending tasks', 'When is my next payroll date?'],
    create_task_comment: ['Show my pending tasks', 'Summarize my attendance this month', 'Show upcoming company holidays'],
    generate_attendance_report: ['Summarize my attendance this month', 'What is my leave balance?', 'Show my pending tasks'],
    generate_activity_summary: ['Summarize my recent announcements', 'Show my pending tasks', 'What is my leave balance?'],
  };
  return map[tool];
}

export function generateAssistantReply(rawPrompt: string): AssistantReply {
  const prompt = rawPrompt.toLowerCase().trim();
  const defaultSuggestions = [
    'Show this month’s revenue',
    'Which products are below reorder level?',
    'Analyze our sales performance',
  ];

  if (/(draft a replenishment|replenishment request|raise.*requisition|create.*purchase requisition|reorder.*(items|products|now))/.test(prompt)) {
    return {
      tool: 'create_purchase_requisition',
      blocks: [
        { type: 'text', text: 'I’ve prepared a draft purchase requisition covering all five active SKUs currently below their reorder level. Review the details below — I won’t submit anything until you approve.' },
        purchaseAction(),
      ],
    };
  }

  if (/(low stock|below reorder|reorder level|replenish|restock)/.test(prompt)) {
    const rows = lowStock
      .slice()
      .sort((a, b) => a.stock / a.reorder - b.stock / b.reorder)
      .map((p) => [
        p.name,
        p.sku,
        `${p.stock} ${p.unit}`,
        `${p.reorder} ${p.unit}`,
        `${Math.max(p.reorder - p.stock, 0)} short`,
        formatCurrency((p.reorder - p.stock) * p.purchasePrice),
      ]);
    return {
      tool: 'get_low_stock_products',
      blocks: [
        { type: 'metrics', items: [
          { label: 'Below reorder level', value: '5 SKUs', delta: 'of 11 active', direction: 'neutral' },
          { label: 'Estimated replenishment', value: '$42,840', delta: 'at cost', direction: 'neutral' },
          { label: 'Most critical', value: 'Dosing Pump DG-600', delta: '11 short', direction: 'down' },
        ] },
        { type: 'table', title: 'Active products below reorder level', columns: ['Product', 'SKU', 'On hand', 'Reorder at', 'Gap', 'Est. cost'], rows, align: ['left', 'left', 'right', 'right', 'right', 'right'] },
        { type: 'warning', title: 'Two items need action this week', body: 'Dosing Pump DG-600 and Flow Sensor FL-300 have incoming stock, but it arrives after their current cover runs out. Gate Valve GT-200 has no confirmed receipt date yet.' },
        purchaseAction(),
      ],
    };
  }

  if (/(draft.*sales order|create.*sales order|sales order draft)/.test(prompt)) {
    return {
      tool: 'create_sales_order_draft',
      blocks: [
        { type: 'text', text: 'Harbor Foods accepted quotation QT-1042 on 15 December. I’ve turned the accepted line items into a draft sales order for your review.' },
        salesOrderAction(),
      ],
    };
  }

  if (/(purchase order|purchase orders|\bpo\b|pending purchase)/.test(prompt)) {
    const open = PURCHASE_ORDERS.filter((po) => !['Closed', 'Received'].includes(po.status));
    return {
      tool: 'get_pending_purchase_orders',
      blocks: [
        { type: 'text', text: `There are ${open.length} open purchase orders worth ${formatCurrency(open.reduce((sum, po) => sum + po.total, 0))} in this demo workspace. Two are waiting on internal steps before they reach suppliers.` },
        { type: 'table', title: 'Open purchase orders', columns: ['PO', 'Supplier', 'Expected', 'Total', 'Status'], rows: open.map((po) => [po.id, po.supplier, po.expected, formatCurrency(po.total), po.status]), align: ['left', 'left', 'left', 'right', 'left'] },
        { type: 'recommendation', title: 'Approve PO-30842 to protect the December build plan', body: 'Vulcan Castings needs approval today to hold the 27 December delivery slot for pump housings. It covers 4 line items and is the only order blocking MO-2218.', impact: 'Prevents an estimated 3-day line stoppage', prompt: 'Show top suppliers by rating' },
      ],
    };
  }

  if (/(expense|spend|cost|burn)/.test(prompt)) {
    return {
      tool: 'analyze_expenses',
      blocks: [
        { type: 'text', text: 'Expenses increased 3.1% month over month to $73,400, while revenue grew 5.5%. Operating leverage is improving, though freight and subcontracting are growing faster than sales.' },
        { type: 'metrics', items: [
          { label: 'December expenses', value: '$73.4k', delta: '3.1% vs Nov', direction: 'up' },
          { label: 'Expense ratio', value: '55.7%', delta: '1.2 pts better', direction: 'up' },
          { label: 'Largest category', value: 'Direct materials', delta: '$34.1k · 46%', direction: 'neutral' },
        ] },
        { type: 'bars', title: 'December spend by category', items: [
          { label: 'Direct materials', display: '$34.1k', value: 100, color: '#4f46e5' },
          { label: 'Payroll', display: '$18.8k', value: 55, color: '#7c83f5' },
          { label: 'Freight & logistics', display: '$8.9k', value: 26, color: '#c9f26b' },
          { label: 'Subcontracting', display: '$6.2k', value: 18, color: '#f2b866' },
          { label: 'Software & facilities', display: '$5.4k', value: 16, color: '#94a3b8' },
        ] },
        { type: 'recommendation', title: 'Renegotiate the two expedited freight lanes', body: 'Expedited shipments to the West Coast cost $3.9k more than their planned rate. Consolidating the last two December dispatches could recover most of that premium without affecting delivery dates.', impact: 'Est. $3.2k monthly savings', prompt: 'Summarize pending purchase orders' },
      ],
    };
  }

  if (/(leave|time off|absence|employee.*pending)/.test(prompt)) {
    const pending = LEAVE_REQUESTS.filter((l) => l.status === 'Pending');
    return {
      tool: 'get_employee_leave_balance',
      blocks: [
        { type: 'metrics', items: [
          { label: 'Pending requests', value: String(pending.length), delta: 'awaiting approval', direction: 'neutral' },
          { label: 'Days requested', value: String(pending.reduce((sum, l) => sum + l.days, 0)), delta: 'across 4 people', direction: 'neutral' },
          { label: 'On leave today', value: '1', delta: 'Ethan Walker', direction: 'neutral' },
        ] },
        { type: 'table', title: 'Leave requests awaiting review', columns: ['Employee', 'Type', 'Dates', 'Days', 'Reason'], rows: pending.map((l) => [l.employee, l.type, `${l.from.slice(5)} → ${l.to.slice(5)}`, String(l.days), l.reason]), align: ['left', 'left', 'left', 'right', 'left'] },
        { type: 'warning', title: 'Cover check for 22–24 December', body: 'Sofia Ramirez and Zara Hussain are the only enterprise account executives. Sofia’s annual leave overlaps with two scheduled renewals; confirm cover before approving.' },
        { type: 'recommendation', title: 'Open leave management to approve', body: 'Approvals update leave balances and notify employees through the HR module. The AI assistant cannot approve leave on your behalf.', impact: '4 requests waiting' },
      ],
    };
  }

  if (/(supplier|vendor)/.test(prompt)) {
    return {
      tool: 'get_supplier_information',
      blocks: [
        { type: 'text', text: 'Here is the current supplier scorecard, ranked by quality and delivery rating. Sensora Electronics is under review after two late sensor batches in November.' },
        { type: 'table', title: 'Supplier performance', columns: ['Supplier', 'Category', 'Terms', 'Rating', 'YTD spend', 'Status'], rows: supplierRows(), align: ['left', 'left', 'left', 'right', 'right', 'left'] },
        { type: 'recommendation', title: 'Keep Sensora on controlled allocation', body: 'FL-300 sensors are single-sourced. Qualify a second supplier before the Q1 build ramp rather than switching immediately, which would put December receipts at risk.', impact: 'Reduces single-source exposure', prompt: 'Which products are below reorder level?' },
      ],
    };
  }

  if (/(generate|business report|report)/.test(prompt)) {
    return {
      tool: 'generate_business_report',
      blocks: [
        { type: 'text', text: 'I’ve assembled the December business report from the demo workspace. The headline: growth is healthy, margin is expanding, and working capital is tied up in five understocked SKUs.' },
        { type: 'metrics', items: [
          { label: 'Revenue (Dec)', value: '$131.8k', delta: '5.5% MoM', direction: 'up' },
          { label: 'Gross margin', value: '38.9%', delta: '1.4 pts MoM', direction: 'up' },
          { label: 'Open pipeline', value: '$671k', delta: 'weighted $334k', direction: 'neutral' },
          { label: 'Overdue receivables', value: '$12.5k', delta: '2 invoices', direction: 'down' },
        ] },
        { type: 'bars', title: 'Revenue by product category · December', items: [
          { label: 'Pumps', display: '$52.4k', value: 100, color: '#4f46e5' },
          { label: 'Valves', display: '$33.8k', value: 65, color: '#7c83f5' },
          { label: 'Sensors', display: '$24.6k', value: 47, color: '#c9f26b' },
          { label: 'Fittings', display: '$12.9k', value: 25, color: '#f2b866' },
          { label: 'Service', display: '$8.1k', value: 15, color: '#94a3b8' },
        ] },
        { type: 'recommendation', title: 'Export the full report from Reports & Analytics', body: 'The reporting module contains the detailed profit & loss, inventory valuation, procurement and workforce views with CSV export.', impact: '9 report packs available', prompt: 'Compare this month’s expenses with last month' },
      ],
    };
  }

  if (/(inventory|stock level|warehouse stock)/.test(prompt)) {
    const totalValue = PRODUCTS.filter((p) => p.status === 'Active').reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
    return {
      tool: 'get_inventory_status',
      blocks: [
        { type: 'text', text: `Inventory across the two demo warehouses is valued at ${formatCurrency(totalValue)} at cost. Availability is healthy overall, but the sensor and dosing pump lines are thin.` },
        { type: 'metrics', items: [
          { label: 'Stock value', value: formatCurrency(totalValue, { compact: true }), delta: 'at cost', direction: 'neutral' },
          { label: 'Active SKUs', value: '11', delta: '5 below reorder', direction: 'down' },
          { label: 'Units on hand', value: '3,243', delta: 'incl. 266 reserved', direction: 'neutral' },
        ] },
        { type: 'table', title: 'Stock by warehouse', columns: ['Warehouse', 'Active SKUs', 'Units on hand', 'Below reorder'], rows: [
          ['Portland Main', '7', '2,751', '3'],
          ['Austin Hub', '4', '492', '2'],
        ], align: ['left', 'right', 'right', 'right'] },
        { type: 'recommendation', title: 'Rebalance before the holiday shutdown', body: 'Two CX-220 pumps can move from Portland to Austin to cover a confirmed January order, avoiding an unnecessary transfer-in purchase.', impact: 'Est. $3.4k avoided', prompt: 'Which products are below reorder level?' },
      ],
    };
  }

  if (/(pending|awaiting|summary).*(leave|employee)/.test(prompt)) {
    return generateAssistantReply('show leave requests');
  }

  // Default: sales / revenue / performance / broad prompts.
  const recent = SALES_ORDERS.filter((order) => !['Draft', 'Completed'].includes(order.status));
  const summaryTail: AIBlock = { type: 'suggestions', prompts: defaultSuggestions };
  return {
    tool: 'get_sales_summary',
    blocks: [
      { type: 'text', text: 'December is tracking ahead of plan. Revenue reached $131.8k, up 5.5% on November, with pumps contributing the largest share of growth. Margins improved as direct material costs grew more slowly than sales.' },
      { type: 'metrics', items: [
        { label: 'December revenue', value: '$131.8k', delta: '5.5% MoM', direction: 'up' },
        { label: 'Orders', value: '132', delta: '8 vs Nov', direction: 'up' },
        { label: 'Avg. order value', value: '$998', delta: '1.6% MoM', direction: 'up' },
        { label: 'Gross margin', value: '38.9%', delta: '1.4 pts MoM', direction: 'up' },
      ] },
      { type: 'bars', title: 'Revenue by category · December', items: [
        { label: 'Pumps', display: '$52.4k', value: 100, color: '#4f46e5' },
        { label: 'Valves', display: '$33.8k', value: 65, color: '#7c83f5' },
        { label: 'Sensors', display: '$24.6k', value: 47, color: '#c9f26b' },
        { label: 'Fittings', display: '$12.9k', value: 25, color: '#f2b866' },
        { label: 'Service', display: '$8.1k', value: 15, color: '#94a3b8' },
      ] },
      { type: 'table', title: 'Orders currently moving through fulfilment', columns: ['Order', 'Customer', 'Value', 'Status'], rows: recent.map((o) => [o.id, o.company, formatCurrency(o.total), o.status]), align: ['left', 'left', 'right', 'left'] },
      { type: 'recommendation', title: 'Prioritise the Helios Foods expansion order', body: 'At $62.4k it is the largest open order this month. Stock is available for five of eleven line items; reserving the remainder now protects the 4 January delivery date.', impact: '$62.4k revenue at stake', prompt: 'Summarize pending purchase orders' },
      summaryTail,
    ],
  };
}
