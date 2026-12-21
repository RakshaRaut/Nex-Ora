import { formatCurrency, uid } from '@/lib/utils';
import { getDemoSnapshot } from '../services/demoBackend';
import { addDays, countWorkingDays, formatDateShort, formatTime, todayISO } from '../lib/dates';
import type { AIToolName, AssistantReply } from '@/features/ai/types';
import type { LeaveType } from '../types';

/**
 * Employee-scoped demo AI engine. It only reads the signed-in employee's own
 * demo snapshot and proposes write actions that the employee must confirm.
 * In production the existing NestJS AI agent serves these restricted tools.
 */

export const EMPLOYEE_TOOLS: { name: AIToolName; label: string; write?: boolean }[] = [
  { name: 'get_my_attendance_summary', label: 'My attendance summary' },
  { name: 'get_my_leave_balance', label: 'My leave balances' },
  { name: 'get_my_payroll', label: 'My payroll information' },
  { name: 'get_my_tasks', label: 'My assigned tasks' },
  { name: 'summarize_announcements', label: 'Company announcements' },
  { name: 'search_company_documents', label: 'Search company documents' },
  { name: 'explain_hr_policy', label: 'Explain HR policies' },
  { name: 'generate_attendance_report', label: 'Attendance report' },
  { name: 'generate_activity_summary', label: 'Activity summary' },
  { name: 'prepare_leave_request', label: 'Leave request draft', write: true },
  { name: 'create_task_comment', label: 'Task comment', write: true },
];

function parseDates(prompt: string): { start: string; end: string } | null {
  const matches = prompt.match(/\d{4}-\d{2}-\d{2}/g);
  if (matches && matches.length >= 2) return { start: matches[0], end: matches[1] };
  if (matches && matches.length === 1) return { start: matches[0], end: matches[0] };
  return null;
}

function parseLeaveType(prompt: string): LeaveType {
  const q = prompt.toLowerCase();
  if (q.includes('sick')) return 'Sick';
  if (q.includes('casual')) return 'Casual';
  if (q.includes('unpaid')) return 'Unpaid';
  if (q.includes('parental')) return 'Parental';
  return 'Annual';
}

function nextWorkday(iso: string): string {
  let cursor = addDays(iso, 1);
  let guard = 0;
  while ((new Date(`${cursor}T00:00:00`).getDay() === 0 || new Date(`${cursor}T00:00:00`).getDay() === 6) && guard < 10) {
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return cursor;
}

export function inferEmployeeTool(prompt: string): AIToolName {
  const q = prompt.toLowerCase();
  if (/(apply|request|prepare|draft|book).*(leave|time off|day off)/.test(q)) return 'prepare_leave_request';
  if (/(add|write|post|create).*(comment|note|update).*(task)|comment on/.test(q)) return 'create_task_comment';
  if (/(policy|policies|rule|rules|guideline|handbook|how do i apply|remote work|maternity|sick leave rule)/.test(q)) return 'explain_hr_policy';
  if (/(search|find).*(document|policy|file|handbook)/.test(q)) return 'search_company_documents';
  if (/(announcement|news|company update|what.s new)/.test(q)) return 'summarize_announcements';
  if (/(attendance report|attendance summary|summarize my attendance|my attendance)/.test(q)) return 'generate_attendance_report';
  if (/(leave balance|leave left|remaining leave|how many leave|days off left)/.test(q)) return 'get_my_leave_balance';
  if (/(payroll|salary|payslip|pay date|paid|pay day|net pay|earnings)/.test(q)) return 'get_my_payroll';
  if (/(task|tasks|todo|to-do|assigned|deadline)/.test(q)) return 'get_my_tasks';
  if (/(holiday|holidays|upcoming)/.test(q)) return 'summarize_announcements';
  if (/(activity|what did i|recent changes|summary of my)/.test(q)) return 'generate_activity_summary';
  return 'generate_attendance_report';
}

const POLICIES: { keys: RegExp; title: string; body: string; href: string }[] = [
  {
    keys: /leave|vacation|time off|annual|sick|casual|parental/,
    title: 'Leave policy',
    body: 'Submit leave from Leave Management, choose the type and dates, add a reason and contact details, and attach a document when required. Your manager reviews the request, then People Operations records it. You can cancel a request while it is pending. Employees cannot approve their own requests. Sick leave longer than two days needs a medical certificate.',
    href: '/employee/leaves',
  },
  {
    keys: /remote|work from home|hybrid|wfh/,
    title: 'Remote work policy',
    body: 'The updated policy allows up to two flexible remote days per week with manager approval. Core working hours and your work location on record do not change. Agree your remote plan with your manager before you submit it.',
    href: '/employee/announcements',
  },
  {
    keys: /attendance|check in|check out|late|working hours/,
    title: 'Attendance policy',
    body: 'Check in once at the start of your workday and check out at the end. One record exists per employee per day. Late arrivals are flagged after 09:15. If a record looks wrong, contact HR through Help and Support. Attendance corrections need authorisation.',
    href: '/employee/attendance',
  },
  {
    keys: /payroll|salary|payslip|pay date|reimburse|expense/,
    title: 'Payroll policy',
    body: 'Payslips are published after the monthly payroll run and are visible only to you in My Payroll. Payroll figures are calculated on the server and never in the browser. For a missing or wrong payslip line, raise a Payroll support request.',
    href: '/employee/payroll',
  },
  {
    keys: /security|password|vpn|access|device/,
    title: 'IT and security policy',
    body: 'Use your Nexora credentials only, keep your password private, and report lost devices to IT immediately. Complete the annual security awareness training when it is assigned to you.',
    href: '/employee/support',
  },
];

function policyReply(prompt: string): AssistantReply {
  const found = POLICIES.find((policy) => policy.keys.test(prompt.toLowerCase()));
  if (!found) {
    return {
      tool: 'explain_hr_policy',
      blocks: [
        { type: 'text', text: 'I can explain Nexora HR policies on leave, remote work, attendance, payroll and IT security. Ask about one of these topics, or open Help and Support for a written answer from People Operations.' },
        { type: 'suggestions', prompts: ['What is the leave policy?', 'What is the remote work policy?', 'How does attendance work?'] },
      ],
    };
  }
  return {
    tool: 'explain_hr_policy',
    blocks: [
      { type: 'text', text: found.body },
      { type: 'recommendation', title: found.title, body: 'Open the related page to take action or read the full details.', impact: 'Company policy', prompt: 'Show my pending tasks' },
    ],
  };
}

function policySearchReply(prompt: string): AssistantReply {
  const q = prompt.toLowerCase();
  const docs = getDemoSnapshot().announcements.filter((item) => `${item.title} ${item.body} ${item.category}`.toLowerCase().includes(q.replace(/(search|find|for|document|documents|policy|file|handbook|the|my|a|an)/g, '').trim() || 'policy'));
  const rows = docs.slice(0, 5).map((item) => [item.title, item.category, formatDateShort(item.publishedAt), item.publishedBy]);
  const attachmentRows = getDemoSnapshot()
    .announcements.flatMap((item) => item.attachments.map((att) => [att.name, item.title, att.size, item.publishedBy]))
    .slice(0, 5);
  return {
    tool: 'search_company_documents',
    blocks: [
      { type: 'text', text: 'I searched the company announcements and policy documents you are authorised to read. Your personal documents stay private.' },
      ...(rows.length > 0
        ? [{ type: 'table' as const, title: 'Matching company documents', columns: ['Document', 'Category', 'Published', 'Owner'], rows }]
        : [{ type: 'text' as const, text: 'No announcements matched that search. I can still explain a policy in plain language.' }]),
      ...(attachmentRows.length > 0
        ? [{ type: 'table' as const, title: 'Recent attachments', columns: ['File', 'From', 'Size', 'Owner'], rows: attachmentRows }]
        : []),
      { type: 'suggestions', prompts: ['What is the leave policy?', 'Summarize my recent announcements'] },
    ],
  };
}

function leaveDraftReply(prompt: string): AssistantReply {
  const snapshot = getDemoSnapshot();
  const today = todayISO();
  const type = parseLeaveType(prompt);
  const parsed = parseDates(prompt);
  const startDate = parsed?.start ?? nextWorkday(today);
  const endDate = parsed?.end ?? nextWorkday(startDate);
  const holidays = new Set(snapshot.holidays.map((holiday) => holiday.date));
  const days = countWorkingDays(startDate, endDate, holidays);
  const balance = snapshot.leaveBalances.find((item) => item.type === type);
  const reasonMatch = prompt.match(/reason[:\s]+(.+)/i);
  const reason = reasonMatch?.[1]?.trim() || `${type} leave request prepared with Nexora AI.`;

  if (days === 0) {
    return {
      tool: 'prepare_leave_request',
      blocks: [
        { type: 'warning', title: 'Those dates contain no working days', body: 'Choose dates that include at least one working day. Weekends and company holidays do not count as leave.' },
        { type: 'suggestions', prompts: ['Show my leave balance', 'What is the leave policy?'] },
      ],
    };
  }

  return {
    tool: 'prepare_leave_request',
    blocks: [
      { type: 'text', text: `I have prepared a ${type.toLowerCase()} leave draft for ${days} working day(s). Check the details below. Nothing is submitted until you approve, and the server checks your balance again.` },
      ...(balance && balance.remaining < days
        ? [{ type: 'warning' as const, title: 'Not enough leave balance', body: `You have ${balance.remaining} ${type.toLowerCase()} day(s) remaining, but this draft needs ${days}. The server will reject it if the balance is too low.` }]
        : []),
      {
        type: 'action',
        id: uid('act'),
        tool: 'prepare_leave_request',
        title: 'Submit leave request draft',
        description: 'This creates a leave request and sends it to your reporting manager for review.',
        fields: [
          { label: 'Leave type', value: type },
          { label: 'Start date', value: formatDateShort(startDate) },
          { label: 'End date', value: formatDateShort(endDate) },
          { label: 'Working days', value: `${days}` },
          { label: 'Reason', value: reason },
          { label: 'Reporting manager', value: snapshot.profile.manager },
        ],
        note: 'The backend checks your leave balance, working calendar and reporting line again before creating the request. You can also edit and submit the request on the Leave Management page.',
        status: 'pending',
        payload: { type, startDate, endDate, reason },
      },
      { type: 'suggestions', prompts: ['What is my leave balance?', 'Show my pending tasks'] },
    ],
  };
}

function taskCommentReply(prompt: string): AssistantReply {
  const snapshot = getDemoSnapshot();
  const idMatch = prompt.match(/TSK-\d+/i);
  const task = idMatch ? snapshot.tasks.find((item) => item.id.toLowerCase() === idMatch[0].toLowerCase()) : snapshot.tasks.find((item) => item.status !== 'Completed') ?? snapshot.tasks[0];
  if (!task) {
    return {
      tool: 'create_task_comment',
      blocks: [{ type: 'text', text: 'You have no assigned tasks to comment on.' }],
    };
  }
  const message = prompt.replace(/^.*?comment (on|for|about)?/i, '').trim() || 'Progress update added with Nexora AI.';
  return {
    tool: 'create_task_comment',
    blocks: [
      { type: 'text', text: 'I prepared a comment for one of your tasks. Review the details and approve to post it.' },
      {
        type: 'action',
        id: uid('act'),
        tool: 'create_task_comment',
        title: 'Add task comment',
        description: 'This posts your comment on the task and notifies the assigner.',
        fields: [
          { label: 'Task', value: task.title },
          { label: 'Task ID', value: task.id },
          { label: 'Current status', value: task.status },
          { label: 'Comment', value: message },
        ],
        note: 'You can edit the comment in My Tasks before you send it. The backend checks that the task is assigned to you before saving.',
        status: 'pending',
        payload: { taskId: task.id, message },
      },
      { type: 'suggestions', prompts: ['Show my pending tasks', 'Summarize my attendance this month'] },
    ],
  };
}

export function generateEmployeeReply(rawPrompt: string): AssistantReply {
  const prompt = rawPrompt.toLowerCase().trim();
  const snapshot = getDemoSnapshot();
  const today = todayISO();
  const holidaySet = new Set(snapshot.holidays.map((holiday) => holiday.date));

  if (/(prepare|apply|request|draft|book).*(leave|time off|day off)|help me apply/.test(prompt)) return leaveDraftReply(rawPrompt);
  if (/(add|write|post|create).*(comment|note).*(task)|comment on/.test(prompt)) return taskCommentReply(rawPrompt);
  if (/(policy|policies|rule|rules|guideline|how do i apply|how does attendance|remote work|maternity)/.test(prompt) && !/(search|find).*(document|file)/.test(prompt)) {
    return policyReply(rawPrompt);
  }
  if (/(search|find).*(document|policy|file|handbook)/.test(prompt)) return policySearchReply(rawPrompt);

  if (/(leave balance|leave left|remaining leave|how many leave|days off left)/.test(prompt)) {
    const rows = snapshot.leaveBalances.map((balance) => [
      balance.type,
      `${balance.allocated}`,
      `${balance.used}`,
      `${balance.pending}`,
      `${balance.remaining}`,
    ]);
    const totalRemaining = snapshot.leaveBalances.reduce((sum, balance) => sum + balance.remaining, 0);
    return {
      tool: 'get_my_leave_balance',
      blocks: [
        { type: 'text', text: `You have ${totalRemaining} leave day(s) remaining across all types. Your annual leave balance is ${snapshot.leaveBalances.find((b) => b.type === 'Annual')?.remaining ?? 0} day(s).` },
        { type: 'table', title: 'Your leave balances', columns: ['Type', 'Allocated', 'Used', 'Pending', 'Remaining'], rows, align: ['left', 'right', 'right', 'right', 'right'] },
        { type: 'suggestions', prompts: ['Help me apply for leave', 'Show my pending tasks'] },
      ],
    };
  }

  if (/(payroll|salary|payslip|pay date|paid|pay day|net pay|earnings|when is my next payroll)/.test(prompt)) {
    const mine = snapshot.payslips.filter((slip) => slip.employeeId === snapshot.profile.id).sort((a, b) => b.periodStart.localeCompare(a.periodStart));
    const latest = mine[0];
    const nextMonth = new Date(`${today.slice(0, 7)}-01T00:00:00`);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const nextDate = addDays(`${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-01`, -2);
    return {
      tool: 'get_my_payroll',
      blocks: [
        { type: 'text', text: `Your next payroll date is ${formatDateShort(nextDate)}. Your latest payslip is for ${latest?.period ?? 'this month'} with net pay of ${formatCurrency(latest?.net ?? 0)}.` },
        { type: 'metrics', items: [
          { label: 'Latest net pay', value: formatCurrency(latest?.net ?? 0), delta: latest?.status ?? '—', direction: 'neutral' },
          { label: 'Basic salary', value: formatCurrency(latest?.basic ?? 0), delta: 'per month', direction: 'neutral' },
          { label: 'Next payroll', value: formatDateShort(nextDate), delta: 'scheduled', direction: 'neutral' },
        ] },
        { type: 'suggestions', prompts: ['Show my leave balance', 'Summarize my attendance this month'] },
      ],
    };
  }

  if (/(announcement|news|company update|what.s new|holiday|holidays|upcoming)/.test(prompt)) {
    const recent = snapshot.announcements.slice(0, 5);
    const rows = recent.map((item) => [item.title, item.category, item.priority, formatDateShort(item.publishedAt)]);
    return {
      tool: 'summarize_announcements',
      blocks: [
        { type: 'text', text: `Here are the ${recent.length} most recent company announcements. Upcoming holidays: ${snapshot.holidays.filter((h) => h.date >= today).map((h) => `${h.title} (${formatDateShort(h.date)})`).join(', ') || 'none scheduled'}.` },
        { type: 'table', title: 'Recent announcements', columns: ['Title', 'Category', 'Priority', 'Published'], rows },
        { type: 'suggestions', prompts: ['Show my pending tasks', 'What is my leave balance?'] },
      ],
    };
  }

  if (/(task|tasks|todo|to-do|assigned|deadline)/.test(prompt)) {
    const openTasks = snapshot.tasks.filter((task) => task.status !== 'Completed');
    const rows = openTasks.map((task) => [task.id, task.title, task.priority, `${task.progress}%`, formatDateShort(task.dueDate)]);
    const overdue = openTasks.filter((task) => task.dueDate < today).length;
    return {
      tool: 'get_my_tasks',
      blocks: [
        { type: 'text', text: `You have ${openTasks.length} open task(s)${overdue ? `, ${overdue} overdue` : ''}. The highest priority item is "${openTasks.find((task) => task.priority === 'Urgent' || task.priority === 'High')?.title ?? 'none'}".` },
        { type: 'table', title: 'Your open tasks', columns: ['ID', 'Task', 'Priority', 'Progress', 'Due'], rows, align: ['left', 'left', 'left', 'right', 'right'] },
        { type: 'suggestions', prompts: ['Add a comment to my task', 'Summarize my attendance this month'] },
      ],
    };
  }

  if (/(activity|what did i|recent changes|summary of my)/.test(prompt)) {
    const rows = snapshot.tasks.slice(0, 4).map((task) => [task.title, task.status, `${task.progress}%`]);
    return {
      tool: 'generate_activity_summary',
      blocks: [
        { type: 'text', text: `Your recent activity: ${snapshot.leaveRequests.filter((r) => r.status === 'Pending').length} pending leave request(s), ${snapshot.documents.filter((d) => d.status === 'Pending Review').length} document(s) under review and ${snapshot.tasks.filter((t) => t.status !== 'Completed').length} open task(s).` },
        { type: 'table', title: 'Task snapshot', columns: ['Task', 'Status', 'Progress'], rows },
        { type: 'suggestions', prompts: ['Show my pending tasks', 'What is my leave balance?'] },
      ],
    };
  }

  if (/(leave|time off|absence)/.test(prompt)) {
    return generateEmployeeReply('What is my leave balance?');
  }

  // Default: attendance summary / report.
  const month = today.slice(0, 7);
  const records = snapshot.attendance.filter((record) => record.date.startsWith(month) && record.date <= today);
  const present = records.filter((r) => r.status === 'Present' || r.status === 'Late' || r.status === 'Remote').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const late = records.filter((r) => r.status === 'Late').length;
  const leave = records.filter((r) => r.status === 'Leave').length;
  const hours = Math.round(records.reduce((sum, r) => sum + r.hours, 0) * 100) / 100;
  const totalWorkingDays = Array.from({ length: Number(today.slice(8, 10)) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
    .filter((date) => {
      const day = new Date(`${date}T00:00:00`).getDay();
      return day !== 0 && day !== 6 && !holidaySet.has(date);
    }).length;
  const percent = totalWorkingDays === 0 ? 0 : Math.round((present / totalWorkingDays) * 1000) / 10;
  const todayRecord = snapshot.attendance.find((record) => record.date === today);

  return {
    tool: 'generate_attendance_report',
    blocks: [
      { type: 'text', text: `This month you have attended ${present} of ${totalWorkingDays} working day(s) (${percent}%). You worked ${hours} hours in total.${todayRecord?.checkIn ? ` Today you checked in at ${formatTime(todayRecord.checkIn)}${todayRecord.checkOut ? ` and checked out at ${formatTime(todayRecord.checkOut)}` : ''}.` : ' You have not checked in today yet.'}` },
      { type: 'metrics', items: [
        { label: 'Attendance', value: `${percent}%`, delta: 'this month', direction: 'neutral' },
        { label: 'Present days', value: `${present}`, delta: `of ${totalWorkingDays} working days`, direction: 'neutral' },
        { label: 'Late arrivals', value: `${late}`, delta: 'this month', direction: 'neutral' },
        { label: 'Absent days', value: `${absent}`, delta: 'this month', direction: 'neutral' },
        { label: 'Leave days', value: `${leave}`, delta: 'this month', direction: 'neutral' },
        { label: 'Total hours', value: `${hours}h`, delta: 'recorded', direction: 'neutral' },
      ] },
      { type: 'suggestions', prompts: ['What is my leave balance?', 'Show my pending tasks', 'Show upcoming company holidays'] },
    ],
  };
}
