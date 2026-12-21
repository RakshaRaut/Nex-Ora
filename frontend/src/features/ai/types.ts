export type AIToolName =
  | 'get_sales_summary'
  | 'get_inventory_status'
  | 'get_low_stock_products'
  | 'get_pending_purchase_orders'
  | 'get_employee_leave_balance'
  | 'create_purchase_requisition'
  | 'create_sales_order_draft'
  | 'generate_business_report'
  | 'analyze_expenses'
  | 'get_supplier_information'
  | 'get_my_attendance_summary'
  | 'get_my_leave_balance'
  | 'get_my_payroll'
  | 'get_my_tasks'
  | 'summarize_announcements'
  | 'search_company_documents'
  | 'explain_hr_policy'
  | 'prepare_leave_request'
  | 'create_task_comment'
  | 'generate_attendance_report'
  | 'generate_activity_summary';

export type ActionStatus = 'pending' | 'executed' | 'rejected';

export interface AIMetric {
  label: string;
  value: string;
  delta?: string;
  direction?: 'up' | 'down' | 'neutral';
}

export interface AIActionField {
  label: string;
  value: string;
}

export type AIBlock =
  | { type: 'text'; text: string }
  | { type: 'metrics'; items: AIMetric[] }
  | { type: 'table'; title?: string; columns: string[]; rows: string[][]; align?: ('left' | 'right')[] }
  | { type: 'bars'; title?: string; items: { label: string; display: string; value: number; color?: string }[] }
  | { type: 'recommendation'; title: string; body: string; impact?: string; prompt?: string }
  | { type: 'warning'; title: string; body: string }
  | { type: 'suggestions'; prompts: string[] }
  | {
      type: 'action';
      id: string;
      tool: AIToolName;
      title: string;
      description: string;
      fields: AIActionField[];
      note: string;
      status: ActionStatus;
      result?: string;
      /** Structured payload the backend needs to execute the action after approval. */
      payload?: Record<string, string | number | undefined>;
    };

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  blocks?: AIBlock[];
  createdAt: string;
}

export interface AIConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AIMessage[];
}

export interface AuditEntry {
  id: string;
  tool: AIToolName;
  title: string;
  decision: 'approved' | 'rejected';
  actor: string;
  time: string;
}

export interface AssistantReply {
  tool: AIToolName;
  blocks: AIBlock[];
}
