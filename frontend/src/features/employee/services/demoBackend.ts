import { uid } from '@/lib/utils';
import {
  addDays,
  addMonths,
  countWorkingDays,
  hoursBetween,
  isWeekend,
  monthDates,
  monthKey,
  nowTime,
  todayISO,
} from '../lib/dates';
import {
  EmployeeApiError,
} from './errors';
import type {
  Announcement,
  AttendanceRecord,
  AttendanceSummary,
  DocumentUploadInput,
  EmployeeActivity,
  EmployeeCalendarEvent,
  EmployeeDashboardData,
  EmployeeDocument,
  EmployeeNotification,
  EmployeeProfile,
  EmployeeTask,
  LeaveApplicationInput,
  LeaveBalance,
  LeaveRequestItem,
  PayrollOverview,
  Payslip,
  ProfileUpdate,
  SupportTicket,
  SupportTicketInput,
  TaskAttachment,
  TaskComment,
  TaskStatus,
  TodayAttendance,
} from '../types';

/**
 * In-memory demo backend for the Employee Self-Service Portal.
 *
 * This mirrors the NestJS employee endpoints so every screen works without a
 * server. It enforces the same business rules the API must enforce (no duplicate
 * check-ins, no checkout without check-in, leave balance limits, payslip
 * ownership, read-only employment fields). Real security must always live on
 * the backend — this module is only used when VITE_USE_DEMO_DATA !== 'false'.
 */

export const DEMO_EMPLOYEE_ID = 'NX-1042';
const OTHER_EMPLOYEE_ID = 'NX-2087';
const MANAGER_NAME = 'Aanya Kapoor';
const MANAGER_EMAIL = 'aanya@northstar.demo';

interface DemoState {
  profile: EmployeeProfile;
  attendance: AttendanceRecord[];
  leaveBalances: LeaveBalance[];
  leaveRequests: LeaveRequestItem[];
  payslips: Payslip[];
  tasks: EmployeeTask[];
  documents: EmployeeDocument[];
  announcements: Announcement[];
  notifications: EmployeeNotification[];
  tickets: SupportTicket[];
  holidays: EmployeeCalendarEvent[];
  personalEvents: EmployeeCalendarEvent[];
  meetings: EmployeeCalendarEvent[];
  trainings: EmployeeCalendarEvent[];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function makePayslip(employeeId: string, monthOffset: number, today: string): Payslip {
  const periodStart = `${monthKey(addMonths(today, monthOffset))}-01`;
  const date = new Date(`${periodStart}T00:00:00`);
  const periodEndDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const periodEnd = `${periodEndDate.getFullYear()}-${String(periodEndDate.getMonth() + 1).padStart(2, '0')}-${String(periodEndDate.getDate()).padStart(2, '0')}`;
  const period = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const basic = 6200;
  const allowances = [
    { label: 'House rent allowance', amount: 1800 },
    { label: 'Transport allowance', amount: 400 },
    { label: 'Special allowance', amount: 600 },
  ];
  const bonuses = monthOffset === -1 ? 750 : monthOffset === -4 ? 1200 : 0;
  const otherEarnings = 0;
  const deductions = [
    { label: 'Income tax', amount: 1450 },
    { label: 'Health insurance', amount: 220 },
    { label: 'Provident fund', amount: 480 },
  ];
  const gross = basic + allowances.reduce((sum, item) => sum + item.amount, 0) + bonuses + otherEarnings;
  const totalDeductions = deductions.reduce((sum, item) => sum + item.amount, 0);
  const paymentDate = addDays(periodEnd, -2);
  return {
    id: `PS-${periodStart.slice(0, 7)}`,
    employeeId,
    period,
    periodStart,
    periodEnd,
    basic,
    allowances,
    bonuses,
    otherEarnings,
    deductions,
    gross,
    totalDeductions,
    net: gross - totalDeductions,
    paymentDate,
    status: 'Paid',
  };
}

function seedState(): DemoState {
  const today = todayISO();
  const days = monthDates(today);
  const profile: EmployeeProfile = {
    id: DEMO_EMPLOYEE_ID,
    firstName: 'Raksha',
    lastName: 'Sharma',
    name: 'Raksha Sharma',
    workEmail: 'raksha.sharma@northstar.demo',
    workPhone: '+1 415 555 0148',
    personalEmail: 'raksha.sharma@gmail.com',
    phone: '+1 415 555 0192',
    dateOfBirth: '1994-08-14',
    gender: 'Female',
    address: '218 Bayview Street, Apt 4B, San Francisco, CA 94107',
    country: 'United States',
    department: 'Product Engineering',
    designation: 'Senior Product Designer',
    employmentType: 'Full-time · Permanent',
    joined: addMonths(today, -34),
    manager: MANAGER_NAME,
    managerEmail: MANAGER_EMAIL,
    location: 'San Francisco HQ · Hybrid',
    status: 'Active',
    emergencyContact: {
      name: 'Vikram Sharma',
      relation: 'Spouse',
      phone: '+1 415 555 0177',
    },
    skills: [
      { name: 'Design systems', level: 'Expert' },
      { name: 'User research', level: 'Advanced' },
      { name: 'Prototyping', level: 'Expert' },
      { name: 'Accessibility (WCAG 2.2)', level: 'Advanced' },
      { name: 'Frontend handoff', level: 'Intermediate' },
    ],
    certifications: [
      { name: 'Certified Professional in Accessibility Core Competencies', issuer: 'IAAP', issued: addMonths(today, -14) },
      { name: 'Google UX Design Professional Certificate', issuer: 'Google', issued: addMonths(today, -40) },
    ],
    education: [
      { degree: 'B.Des. Interaction Design', institution: 'National Institute of Design', year: '2016', grade: 'First class with distinction' },
      { degree: 'Certificate in Human-Computer Interaction', institution: 'Stanford Online', year: '2019', grade: 'Completed' },
    ],
    training: [
      { title: 'Designing accessible enterprise workflows', provider: 'Nexora Academy', completed: addMonths(today, -2), hours: 6 },
      { title: 'Facilitation for product discovery', provider: 'IDEO U', completed: addMonths(today, -8), hours: 10 },
      { title: 'Security essentials for every employee', provider: 'Nexora IT', completed: addMonths(today, -5), hours: 2 },
    ],
    experience: [
      { company: 'Nexora', role: 'Senior Product Designer', from: addMonths(today, -34), to: 'Present' },
      { company: 'Lumen Labs', role: 'Product Designer', from: addMonths(today, -62), to: addMonths(today, -35) },
      { company: 'Brightline Studio', role: 'UI Designer', from: addMonths(today, -86), to: addMonths(today, -63) },
    ],
  };

  // Attendance for the current month, up to yesterday. Today is left open so the employee can check in.
  const attendance: AttendanceRecord[] = [];
  let workdayIndex = 0;
  for (const date of days) {
    if (date >= today) break;
    if (isWeekend(date)) continue;
    workdayIndex += 1;
    const late = workdayIndex % 7 === 3;
    const absent = workdayIndex === 9;
    const onLeave = workdayIndex === 5;
    if (absent) {
      attendance.push({ id: uid('att'), date, checkIn: null, checkOut: null, hours: 0, status: 'Absent', remarks: 'No attendance recorded' });
      continue;
    }
    if (onLeave) {
      attendance.push({ id: uid('att'), date, checkIn: null, checkOut: null, hours: 0, status: 'Leave', remarks: 'Approved casual leave' });
      continue;
    }
    const checkIn = late ? '09:38' : workdayIndex % 4 === 0 ? '08:57' : '09:04';
    const checkOut = workdayIndex % 6 === 2 ? '17:32' : '18:12';
    attendance.push({
      id: uid('att'),
      date,
      checkIn,
      checkOut,
      hours: hoursBetween(checkIn, checkOut),
      status: late ? 'Late' : 'Present',
      remarks: late ? 'Late arrival — traffic delay' : undefined,
    });
  }

  const leaveBalances: LeaveBalance[] = [
    { type: 'Annual', allocated: 24, used: 8, pending: 2, remaining: 14 },
    { type: 'Sick', allocated: 12, used: 3, pending: 0, remaining: 9 },
    { type: 'Casual', allocated: 8, used: 2, pending: 0, remaining: 6 },
    { type: 'Unpaid', allocated: 5, used: 0, pending: 0, remaining: 5 },
    { type: 'Parental', allocated: 12, used: 0, pending: 0, remaining: 12 },
  ];

  const leaveRequests: LeaveRequestItem[] = [
    {
      id: 'LV-2041',
      type: 'Annual',
      startDate: addDays(today, 12),
      endDate: addDays(today, 14),
      days: countWorkingDays(addDays(today, 12), addDays(today, 14)),
      submittedAt: addDays(today, -3),
      reason: 'Family visit during the winter break.',
      contactDuringLeave: '+1 415 555 0192',
      status: 'Pending',
      approval: [
        { label: 'Submitted', actor: 'Raksha Sharma', date: addDays(today, -3), state: 'done' },
        { label: 'Manager review', actor: MANAGER_NAME, state: 'current' },
        { label: 'HR record', actor: 'People Operations', state: 'upcoming' },
      ],
    },
    {
      id: 'LV-2036',
      type: 'Casual',
      startDate: addDays(today, -16),
      endDate: addDays(today, -16),
      days: 1,
      submittedAt: addDays(today, -20),
      reason: 'Personal errand.',
      contactDuringLeave: '+1 415 555 0192',
      status: 'Approved',
      approval: [
        { label: 'Submitted', actor: 'Raksha Sharma', date: addDays(today, -20), state: 'done' },
        { label: 'Manager review', actor: MANAGER_NAME, date: addDays(today, -19), state: 'done', comment: 'Approved. Enjoy your day.' },
        { label: 'HR record', actor: 'People Operations', date: addDays(today, -19), state: 'done' },
      ],
      managerComment: 'Approved. Enjoy your day.',
    },
    {
      id: 'LV-2019',
      type: 'Sick',
      startDate: addDays(today, -48),
      endDate: addDays(today, -47),
      days: 2,
      submittedAt: addDays(today, -48),
      reason: 'Flu and fever. Medical certificate attached.',
      documentName: 'medical-certificate.pdf',
      status: 'Approved',
      approval: [
        { label: 'Submitted', actor: 'Raksha Sharma', date: addDays(today, -48), state: 'done' },
        { label: 'Manager review', actor: MANAGER_NAME, date: addDays(today, -47), state: 'done' },
        { label: 'HR record', actor: 'People Operations', date: addDays(today, -47), state: 'done' },
      ],
    },
    {
      id: 'LV-1998',
      type: 'Annual',
      startDate: addDays(today, -94),
      endDate: addDays(today, -92),
      days: 3,
      submittedAt: addDays(today, -100),
      reason: 'Short trip with family.',
      status: 'Rejected',
      approval: [
        { label: 'Submitted', actor: 'Raksha Sharma', date: addDays(today, -100), state: 'done' },
        { label: 'Manager review', actor: MANAGER_NAME, date: addDays(today, -98), state: 'rejected', comment: 'Quarter-end release week — please pick another week.' },
        { label: 'HR record', actor: 'People Operations', state: 'upcoming' },
      ],
      managerComment: 'Quarter-end release week — please pick another week.',
    },
    {
      id: 'LV-1961',
      type: 'Unpaid',
      startDate: addDays(today, -140),
      endDate: addDays(today, -138),
      days: 3,
      submittedAt: addDays(today, -150),
      reason: 'Extended personal leave.',
      status: 'Cancelled',
      approval: [
        { label: 'Submitted', actor: 'Raksha Sharma', date: addDays(today, -150), state: 'done' },
        { label: 'Withdrawn by employee', actor: 'Raksha Sharma', date: addDays(today, -146), state: 'done' },
      ],
    },
  ];

  const payslips: Payslip[] = [-1, -2, -3, -4, -5, -6].map((offset) => makePayslip(DEMO_EMPLOYEE_ID, offset, today));
  // A record that belongs to another employee. It must never be returned to this user.
  payslips.push(makePayslip(OTHER_EMPLOYEE_ID, -1, today));

  const tasks: EmployeeTask[] = [
    {
      id: 'TSK-482',
      title: 'Finalise checkout redesign accessibility review',
      description: 'Complete the WCAG 2.2 AA review for the redesigned checkout flow and log findings for the frontend team.',
      priority: 'High',
      assignedBy: MANAGER_NAME,
      createdDate: addDays(today, -6),
      dueDate: addDays(today, 2),
      status: 'In Progress',
      progress: 65,
      comments: [
        { id: 'c1', author: 'Raksha Sharma', message: 'Keyboard traps fixed on the address step. Reviewing the payment step next.', createdAt: addDays(today, -2) },
        { id: 'c2', author: MANAGER_NAME, message: 'Please add the screen-reader notes to the handoff doc.', createdAt: addDays(today, -1) },
      ],
      attachments: [{ id: 'a1', name: 'checkout-audit-notes.pdf', size: '820 KB' }],
    },
    {
      id: 'TSK-479',
      title: 'Prepare Q1 design system roadmap',
      description: 'Draft the Q1 roadmap for design system tokens, component documentation and adoption targets.',
      priority: 'Medium',
      assignedBy: MANAGER_NAME,
      createdDate: addDays(today, -9),
      dueDate: addDays(today, 6),
      status: 'To Do',
      progress: 0,
      comments: [],
      attachments: [],
    },
    {
      id: 'TSK-471',
      title: 'Publish onboarding workflow component guidelines',
      description: 'Add usage guidance and accessibility notes for the onboarding workflow components.',
      priority: 'Medium',
      assignedBy: 'Diego Alvarez',
      createdDate: addDays(today, -14),
      dueDate: addDays(today, -1),
      status: 'Under Review',
      progress: 90,
      comments: [
        { id: 'c3', author: 'Raksha Sharma', message: 'Submitted for review with three usage examples.', createdAt: addDays(today, -3) },
      ],
      attachments: [{ id: 'a2', name: 'onboarding-guidelines-draft.docx', size: '1.2 MB' }],
    },
    {
      id: 'TSK-465',
      title: 'Customer interview synthesis — warehouse teams',
      description: 'Summarise the six discovery interviews and highlight the top three workflow pain points.',
      priority: 'High',
      assignedBy: MANAGER_NAME,
      createdDate: addDays(today, -22),
      dueDate: addDays(today, -8),
      status: 'Completed',
      progress: 100,
      comments: [
        { id: 'c4', author: 'Raksha Sharma', message: 'Synthesis published. Top themes shared with product.', createdAt: addDays(today, -10) },
      ],
      attachments: [{ id: 'a3', name: 'interview-synthesis.pdf', size: '2.4 MB' }],
    },
    {
      id: 'TSK-458',
      title: 'Update attendance widget microcopy',
      description: 'Rewrite the attendance widget states to match the Nexora content style guide.',
      priority: 'Low',
      assignedBy: 'Sofia Ramirez',
      createdDate: addDays(today, -25),
      dueDate: addDays(today, 9),
      status: 'To Do',
      progress: 0,
      comments: [],
      attachments: [],
    },
    {
      id: 'TSK-490',
      title: 'Complete annual security awareness training',
      description: 'Finish the mandatory security awareness module and acknowledge the acceptable use policy.',
      priority: 'Urgent',
      assignedBy: 'People Operations',
      createdDate: addDays(today, -2),
      dueDate: addDays(today, 1),
      status: 'In Progress',
      progress: 40,
      comments: [],
      attachments: [],
    },
  ];

  const documents: EmployeeDocument[] = [
    { id: 'DOC-101', name: 'Employment agreement.pdf', category: 'Employment Documents', uploadedAt: addMonths(today, -34), expiryDate: null, status: 'Verified', size: '1.8 MB', mimeType: 'application/pdf', uploadedBy: 'hr', canDelete: false },
    { id: 'DOC-102', name: 'Passport scan.pdf', category: 'Identification Documents', uploadedAt: addMonths(today, -12), expiryDate: addMonths(today, 30), status: 'Verified', size: '2.1 MB', mimeType: 'application/pdf', uploadedBy: 'employee', canDelete: false },
    { id: 'DOC-103', name: 'Signed NDA.pdf', category: 'Contracts', uploadedAt: addMonths(today, -34), expiryDate: null, status: 'Verified', size: '640 KB', mimeType: 'application/pdf', uploadedBy: 'hr', canDelete: false },
    { id: 'DOC-104', name: 'Design systems certificate.pdf', category: 'Certificates', uploadedAt: addMonths(today, -8), expiryDate: null, status: 'Pending Review', size: '980 KB', mimeType: 'application/pdf', uploadedBy: 'employee', canDelete: true },
    { id: 'DOC-105', name: 'B.Des degree certificate.pdf', category: 'Educational Documents', uploadedAt: addMonths(today, -34), expiryDate: null, status: 'Verified', size: '1.4 MB', mimeType: 'application/pdf', uploadedBy: 'employee', canDelete: false },
    { id: 'DOC-106', name: 'Accessibility training certificate.pdf', category: 'Training Certificates', uploadedAt: addMonths(today, -2), expiryDate: null, status: 'Pending Review', size: '760 KB', mimeType: 'application/pdf', uploadedBy: 'employee', canDelete: true },
    { id: 'DOC-107', name: `Payslip ${monthKey(addMonths(today, -1))}.pdf`, category: 'Payslips', uploadedAt: addDays(today, -5), expiryDate: null, status: 'Verified', size: '220 KB', mimeType: 'application/pdf', uploadedBy: 'hr', canDelete: false },
    { id: 'DOC-108', name: 'Driving licence (expired).pdf', category: 'Identification Documents', uploadedAt: addMonths(today, -60), expiryDate: addDays(today, -10), status: 'Expired', size: '1.1 MB', mimeType: 'application/pdf', uploadedBy: 'employee', canDelete: true },
  ];

  const announcements: Announcement[] = [
    {
      id: 'ANN-301',
      title: 'Office closure for the winter holidays',
      body: 'All Nexora offices will be closed for the winter holidays. Our support desk will run on a reduced schedule. Please submit any leave requests and complete time-sensitive tasks before the break. Emergency IT support remains available through the Help and Support page.',
      publishedBy: 'People Operations',
      publishedAt: addDays(today, -1),
      category: 'Holidays',
      priority: 'Important',
      attachments: [{ name: 'winter-holiday-schedule.pdf', size: '430 KB' }],
      read: false,
    },
    {
      id: 'ANN-302',
      title: 'Updated remote work policy — effective next month',
      body: 'The updated remote work policy now allows up to two flexible remote days per week with manager approval. Review the full policy document before submitting your next remote work plan. The policy update does not change your core working hours or your work location on record.',
      publishedBy: 'Human Resources',
      publishedAt: addDays(today, -3),
      category: 'Policy Updates',
      priority: 'Important',
      attachments: [{ name: 'remote-work-policy-updated.pdf', size: '610 KB' }],
      read: false,
    },
    {
      id: 'ANN-303',
      title: 'Annual security awareness training is due soon',
      body: 'All employees must complete the annual security awareness training module. The course takes about 45 minutes and is available in the Learning portal. Your assigned task is already in My Tasks.',
      publishedBy: 'Information Security',
      publishedAt: addDays(today, -2),
      category: 'Training',
      priority: 'Urgent',
      attachments: [],
      read: true,
    },
    {
      id: 'ANN-304',
      title: 'New design system components now available',
      body: 'The latest release adds tables, filter bars and accessible date pickers to the shared component library. Documentation and migration notes are available in the design system workspace.',
      publishedBy: 'Product Engineering',
      publishedAt: addDays(today, -6),
      category: 'General',
      priority: 'Normal',
      attachments: [{ name: 'release-notes.pdf', size: '340 KB' }],
      read: true,
    },
    {
      id: 'ANN-305',
      title: 'Quarterly town hall — save the date',
      body: 'Join the quarterly town hall for an update on company priorities, customer wins and the product roadmap. A calendar invitation has been added to your calendar.',
      publishedBy: 'Office of the CEO',
      publishedAt: addDays(today, -8),
      category: 'Events',
      priority: 'Normal',
      attachments: [],
      read: true,
    },
    {
      id: 'ANN-306',
      title: 'Building access system maintenance',
      body: 'The building access system will be upgraded this weekend. Badge access may take a few seconds longer on Monday morning. Carry your employee ID card as a backup.',
      publishedBy: 'Workplace Operations',
      publishedAt: addDays(today, -10),
      category: 'HR',
      priority: 'Normal',
      attachments: [],
      read: true,
    },
  ];

  const notifications: EmployeeNotification[] = [
    { id: 'EN-901', title: 'Leave request LV-2041 is pending review', body: 'Your manager Aanya Kapoor has received your annual leave request.', category: 'Leave', time: '2h ago', createdAt: addDays(today, 0), read: false, href: '/employee/leaves' },
    { id: 'EN-902', title: 'Task due tomorrow: Security awareness training', body: 'Complete the mandatory annual security awareness training module.', category: 'Tasks', time: '5h ago', createdAt: addDays(today, 0), read: false, href: '/employee/tasks' },
    { id: 'EN-903', title: 'Payslip available for last month', body: 'Your latest payslip is ready to view and download in My Payroll.', category: 'Payroll', time: 'Yesterday', createdAt: addDays(today, -1), read: false, href: '/employee/payroll' },
    { id: 'EN-904', title: 'Office closure for the winter holidays', body: 'People Operations published a new holiday announcement.', category: 'Announcements', time: 'Yesterday', createdAt: addDays(today, -1), read: false, href: '/employee/announcements' },
    { id: 'EN-905', title: 'Document verified: Passport scan', body: 'Your identification document has been verified by People Operations.', category: 'Documents', time: '3 days ago', createdAt: addDays(today, -3), read: true, href: '/employee/documents' },
    { id: 'EN-906', title: 'Upcoming meeting: Weekly product design sync', body: 'The weekly design sync is scheduled for tomorrow at 10:30 AM.', category: 'Meetings', time: '3 days ago', createdAt: addDays(today, -3), read: true, href: '/employee/calendar' },
    { id: 'EN-907', title: 'Attendance recorded for this month', body: 'Your monthly attendance summary is available.', category: 'Attendance', time: '5 days ago', createdAt: addDays(today, -5), read: true, href: '/employee/attendance' },
    { id: 'EN-908', title: 'Password change reminder', body: 'Your account password will expire in 14 days. Update it from Settings.', category: 'System', time: '1 week ago', createdAt: addDays(today, -7), read: true, href: '/employee/settings' },
  ];

  const tickets: SupportTicket[] = [
    {
      id: 'SUP-1042',
      subject: 'Payslip PDF does not include the bonus line',
      category: 'Payroll',
      description: 'The payslip for last month shows the bonus in the preview but the downloaded PDF does not list it separately.',
      priority: 'Medium',
      status: 'In Progress',
      createdAt: addDays(today, -4),
      updatedAt: addDays(today, -2),
    },
    {
      id: 'SUP-1018',
      subject: 'VPN access from home network',
      category: 'IT',
      description: 'VPN disconnects every few minutes when I work from home. Could you check my profile?',
      priority: 'High',
      status: 'Resolved',
      createdAt: addDays(today, -18),
      updatedAt: addDays(today, -14),
    },
  ];

  const holidays: EmployeeCalendarEvent[] = [
    { id: 'HOL-1', title: 'Winter Holiday — office closed', date: addDays(today, 7), type: 'holiday', description: 'All Nexora offices are closed.' },
    { id: 'HOL-2', title: 'New Year’s Day', date: addDays(today, 14), type: 'holiday', description: 'Public holiday.' },
    { id: 'HOL-3', title: 'Nexora Foundation Day', date: addDays(today, 32), type: 'holiday', description: 'Company-wide holiday.' },
  ];

  const personalEvents: EmployeeCalendarEvent[] = [
    { id: 'PER-1', title: 'Dentist appointment', date: addDays(today, 3), time: '17:30', type: 'personal', description: 'Personal appointment after work.' },
    { id: 'PER-2', title: 'Design portfolio review', date: addDays(today, 10), time: '12:00', type: 'personal', description: 'Personal development session.' },
  ];

  const meetings: EmployeeCalendarEvent[] = [
    { id: 'MTG-1', title: 'Weekly product design sync', date: addDays(today, 1), time: '10:30', type: 'meeting', location: 'Meet · Design room', description: 'Weekly sync with the product design team.' },
    { id: 'MTG-2', title: 'Checkout accessibility review', date: addDays(today, 4), time: '14:00', type: 'meeting', location: 'Meet · Room 4B', description: 'Walk through the checkout audit findings.' },
    { id: 'MTG-3', title: 'Quarterly town hall', date: addDays(today, 9), time: '15:00', type: 'meeting', location: 'Auditorium + livestream', description: 'Company priorities and roadmap.' },
  ];

  const trainings: EmployeeCalendarEvent[] = [
    { id: 'TRN-1', title: 'Design systems advanced workshop', date: addDays(today, 5), time: '10:00', type: 'training', location: 'Learning portal', description: 'Optional workshop on token architecture.' },
    { id: 'TRN-2', title: 'Security awareness module deadline', date: addDays(today, 1), time: '18:00', type: 'deadline', description: 'Complete the mandatory annual security awareness module.' },
  ];

  return {
    profile,
    attendance,
    leaveBalances,
    leaveRequests,
    payslips,
    tasks,
    documents,
    announcements,
    notifications,
    tickets,
    holidays,
    personalEvents,
    meetings,
    trainings,
  };
}

let state: DemoState = seedState();

/** Restores the demo dataset. Intended for tests only. */
export function resetDemoBackend() {
  state = seedState();
}

/** Snapshot hook used by the employee AI engine so answers use live demo data. */
export function getDemoSnapshot() {
  return clone(state);
}

/* ------------------------------- Attendance ---------------------------------- */

export function getTodayAttendance(): TodayAttendance {
  const today = todayISO();
  const record = state.attendance.find((item) => item.date === today);
  return {
    date: today,
    checkIn: record?.checkIn ?? null,
    checkOut: record?.checkOut ?? null,
    hours: record?.hours ?? 0,
    status: record?.status ?? 'Not marked',
    canCheckIn: !record?.checkIn,
    canCheckOut: Boolean(record?.checkIn && !record?.checkOut),
    canRequestCorrection: false,
  };
}

export function getAttendanceHistory(): AttendanceRecord[] {
  const today = todayISO();
  const month = monthKey(today);
  const recorded = clone(state.attendance).sort((a, b) => b.date.localeCompare(a.date));
  // Include non-working days of the month that have no record so the calendar is complete.
  const rows: AttendanceRecord[] = recorded.map((record) => ({ ...record, remarks: record.remarks ?? '' }));
  const seen = new Set(rows.map((row) => row.date));
  for (const date of monthDates(today)) {
    if (date > today || seen.has(date)) continue;
    if (monthKey(date) !== month) continue;
    if (isWeekend(date)) {
      rows.push({ id: `wk-${date}`, date, checkIn: null, checkOut: null, hours: 0, status: 'Weekend', remarks: '' });
    } else if (state.holidays.some((holiday) => holiday.date === date)) {
      rows.push({ id: `hol-${date}`, date, checkIn: null, checkOut: null, hours: 0, status: 'Holiday', remarks: '' });
    }
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export function getAttendanceSummary(scope: 'month' | 'all' = 'month'): AttendanceSummary {
  const today = todayISO();
  const month = monthKey(today);
  const monthDays = monthDates(today).filter((date) => date <= today);
  const totalWorkingDays = monthDays.filter((date) => !isWeekend(date) && !state.holidays.some((h) => h.date === date)).length;
  const records = state.attendance.filter((record) => record.date <= today && (scope === 'all' || monthKey(record.date) === month));
  const presentDays = records.filter((r) => r.status === 'Present' || r.status === 'Remote' || r.status === 'Late').length;
  const absentDays = records.filter((r) => r.status === 'Absent').length;
  const lateArrivals = records.filter((r) => r.status === 'Late').length;
  const leaveDays = records.filter((r) => r.status === 'Leave').length;
  const totalHours = Math.round(records.reduce((sum, r) => sum + r.hours, 0) * 100) / 100;
  const attendancePercent = totalWorkingDays === 0 ? 0 : Math.round((presentDays / totalWorkingDays) * 1000) / 10;
  return { totalWorkingDays, presentDays, absentDays, lateArrivals, leaveDays, totalHours, attendancePercent };
}

export function checkIn(): TodayAttendance {
  const today = todayISO();
  const existing = state.attendance.find((item) => item.date === today);
  if (existing?.checkIn) {
    throw new EmployeeApiError(409, 'ALREADY_CHECKED_IN', 'You have already checked in today.');
  }
  const time = nowTime();
  if (existing) {
    existing.checkIn = time;
    existing.status = time > '09:15' ? 'Late' : 'Present';
  } else {
    state.attendance.push({
      id: uid('att'),
      date: today,
      checkIn: time,
      checkOut: null,
      hours: 0,
      status: time > '09:15' ? 'Late' : 'Present',
      remarks: '',
    });
  }
  return getTodayAttendance();
}

export function checkOut(): TodayAttendance {
  const today = todayISO();
  const record = state.attendance.find((item) => item.date === today);
  if (!record?.checkIn) {
    throw new EmployeeApiError(409, 'NOT_CHECKED_IN', 'Check in first before you check out.');
  }
  if (record.checkOut) {
    throw new EmployeeApiError(409, 'ALREADY_CHECKED_OUT', 'You have already checked out today.');
  }
  const time = nowTime();
  record.checkOut = time;
  record.hours = hoursBetween(record.checkIn, time);
  return getTodayAttendance();
}

/* ---------------------------------- Leave ------------------------------------ */

export function getLeaveBalances(): LeaveBalance[] {
  return clone(state.leaveBalances);
}

export function getLeaveRequests(): LeaveRequestItem[] {
  return clone(state.leaveRequests).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export function getLeaveRequest(id: string): LeaveRequestItem {
  const request = state.leaveRequests.find((item) => item.id === id);
  if (!request) throw new EmployeeApiError(404, 'LEAVE_NOT_FOUND', 'That leave request no longer exists.');
  return clone(request);
}

export function applyLeave(input: LeaveApplicationInput): LeaveRequestItem {
  const today = todayISO();
  if (!input.startDate || !input.endDate) {
    throw new EmployeeApiError(400, 'INVALID_DATES', 'Choose a start date and an end date.');
  }
  if (input.endDate < input.startDate) {
    throw new EmployeeApiError(400, 'INVALID_RANGE', 'The end date must be on or after the start date.');
  }
  if (!input.reason?.trim() || input.reason.trim().length < 5) {
    throw new EmployeeApiError(400, 'REASON_REQUIRED', 'Add a short reason for your leave request.');
  }
  const holidays = new Set(state.holidays.map((holiday) => holiday.date));
  const days = countWorkingDays(input.startDate, input.endDate, holidays);
  if (days === 0) {
    throw new EmployeeApiError(400, 'NO_WORKING_DAYS', 'The selected dates contain no working days.');
  }
  const balance = state.leaveBalances.find((item) => item.type === input.type);
  if (!balance) throw new EmployeeApiError(400, 'INVALID_TYPE', 'Choose a valid leave type.');
  if (balance.remaining < days) {
    throw new EmployeeApiError(400, 'INSUFFICIENT_BALANCE', `You only have ${balance.remaining} ${input.type.toLowerCase()} leave day(s) remaining.`);
  }
  const id = `LV-${2050 + state.leaveRequests.length}`;
  const request: LeaveRequestItem = {
    id,
    type: input.type,
    startDate: input.startDate,
    endDate: input.endDate,
    days,
    submittedAt: today,
    reason: input.reason.trim(),
    contactDuringLeave: input.contactDuringLeave?.trim() || undefined,
    documentName: input.documentName?.trim() || undefined,
    status: 'Pending',
    approval: [
      { label: 'Submitted', actor: state.profile.name, date: today, state: 'done' },
      { label: 'Manager review', actor: state.profile.manager, state: 'current' },
      { label: 'HR record', actor: 'People Operations', state: 'upcoming' },
    ],
  };
  state.leaveRequests.unshift(request);
  balance.pending += days;
  balance.remaining = Math.max(0, balance.allocated - balance.used - balance.pending);
  return clone(request);
}

export function cancelLeave(id: string): LeaveRequestItem {
  const request = state.leaveRequests.find((item) => item.id === id);
  if (!request) throw new EmployeeApiError(404, 'LEAVE_NOT_FOUND', 'That leave request no longer exists.');
  if (request.status !== 'Pending' && request.status !== 'Draft') {
    throw new EmployeeApiError(409, 'NOT_CANCELLABLE', 'Only pending leave requests can be cancelled.');
  }
  const balance = state.leaveBalances.find((item) => item.type === request.type);
  if (balance && request.status === 'Pending') {
    balance.pending = Math.max(0, balance.pending - request.days);
    balance.remaining = Math.max(0, balance.allocated - balance.used - balance.pending);
  }
  request.status = 'Cancelled';
  request.approval = [
    ...request.approval.filter((step) => step.state === 'done').slice(0, 1),
    { label: 'Cancelled by employee', actor: state.profile.name, date: todayISO(), state: 'done' },
  ];
  return clone(request);
}

/* --------------------------------- Payroll ----------------------------------- */

export function getMyPayslips(): Payslip[] {
  return clone(state.payslips.filter((slip) => slip.employeeId === DEMO_EMPLOYEE_ID));
}

export function getMyPayslip(id: string): Payslip {
  const slip = state.payslips.find((item) => item.id === id);
  if (!slip) throw new EmployeeApiError(404, 'PAYSLIP_NOT_FOUND', 'That payslip was not found.');
  if (slip.employeeId !== DEMO_EMPLOYEE_ID) {
    throw new EmployeeApiError(403, 'FORBIDDEN', 'You can only access your own payslips.');
  }
  return clone(slip);
}

export function getPayrollOverview(): PayrollOverview {
  const mine = state.payslips.filter((slip) => slip.employeeId === DEMO_EMPLOYEE_ID).sort((a, b) => b.periodStart.localeCompare(a.periodStart));
  const latest = mine[0];
  const today = todayISO();
  const nextMonth = addMonths(`${monthKey(today)}-01`, 1);
  const nextPayrollDate = addDays(nextMonth, -2);
  const ytd = mine.filter((slip) => slip.periodStart.startsWith(today.slice(0, 4)));
  return {
    employeeId: DEMO_EMPLOYEE_ID,
    currency: 'USD',
    basicSalary: latest.basic,
    totalAllowances: latest.allowances.reduce((sum, item) => sum + item.amount, 0),
    grossMonthly: latest.gross,
    nextPayrollDate,
    paymentStatus: 'Paid',
    ytdEarnings: ytd.reduce((sum, slip) => sum + slip.gross, 0),
    ytdDeductions: ytd.reduce((sum, slip) => sum + slip.totalDeductions, 0),
    latestPayslipId: latest.id,
  };
}

/* ---------------------------------- Tasks ------------------------------------ */

export function getMyTasks(): EmployeeTask[] {
  return clone(state.tasks);
}

export function getTask(id: string): EmployeeTask {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new EmployeeApiError(404, 'TASK_NOT_FOUND', 'That task no longer exists.');
  return clone(task);
}

const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Under Review', 'Completed'];

export function updateTaskStatus(id: string, status: TaskStatus): EmployeeTask {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new EmployeeApiError(404, 'TASK_NOT_FOUND', 'That task no longer exists.');
  if (!TASK_STATUSES.includes(status)) throw new EmployeeApiError(400, 'INVALID_STATUS', 'That task status is not valid.');
  task.status = status;
  if (status === 'Completed') task.progress = 100;
  else if (status === 'To Do') task.progress = 0;
  else if (status === 'In Progress' && task.progress === 0) task.progress = 10;
  else if (status === 'Under Review' && task.progress < 80) task.progress = 80;
  return clone(task);
}

export function updateTaskProgress(id: string, progress: number): EmployeeTask {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new EmployeeApiError(404, 'TASK_NOT_FOUND', 'That task no longer exists.');
  const next = Math.min(100, Math.max(0, Math.round(progress)));
  task.progress = next;
  if (next === 100) task.status = 'Completed';
  else if (next > 0 && task.status === 'To Do') task.status = 'In Progress';
  return clone(task);
}

export function addTaskAttachment(id: string, name: string): TaskAttachment {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new EmployeeApiError(404, 'TASK_NOT_FOUND', 'That task no longer exists.');
  const clean = name.trim();
  if (!clean) throw new EmployeeApiError(400, 'ATTACHMENT_REQUIRED', 'Choose a file to attach.');
  const attachment: TaskAttachment = { id: uid('att-file'), name: clean, size: '320 KB' };
  task.attachments.push(attachment);
  return clone(attachment);
}

export function addTaskComment(id: string, message: string): TaskComment {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new EmployeeApiError(404, 'TASK_NOT_FOUND', 'That task no longer exists.');
  const text = message.trim();
  if (!text) throw new EmployeeApiError(400, 'COMMENT_REQUIRED', 'Write a comment before you send it.');
  const comment: TaskComment = { id: uid('cmt'), author: state.profile.name, message: text, createdAt: todayISO() };
  task.comments.push(comment);
  return clone(comment);
}

/* -------------------------------- Documents ---------------------------------- */

export function getMyDocuments(): EmployeeDocument[] {
  return clone(state.documents).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function uploadDocument(input: DocumentUploadInput): EmployeeDocument {
  if (!input.name?.trim()) throw new EmployeeApiError(400, 'NAME_REQUIRED', 'Choose a file to upload.');
  const document: EmployeeDocument = {
    id: `DOC-${110 + state.documents.length}`,
    name: input.name.trim(),
    category: input.category,
    uploadedAt: todayISO(),
    expiryDate: input.expiryDate ?? null,
    status: 'Pending Review',
    size: input.size ?? '420 KB',
    mimeType: input.mimeType ?? 'application/pdf',
    uploadedBy: 'employee',
    canDelete: true,
  };
  state.documents.unshift(document);
  return clone(document);
}

export function deleteDocument(id: string): { id: string } {
  const index = state.documents.findIndex((item) => item.id === id);
  if (index === -1) throw new EmployeeApiError(404, 'DOCUMENT_NOT_FOUND', 'That document no longer exists.');
  const document = state.documents[index];
  if (document.uploadedBy !== 'employee' || !document.canDelete) {
    throw new EmployeeApiError(403, 'FORBIDDEN', 'You can only delete documents you uploaded.');
  }
  if (document.status === 'Verified') {
    throw new EmployeeApiError(409, 'VERIFIED_DOCUMENT', 'Verified documents cannot be deleted.');
  }
  state.documents.splice(index, 1);
  return { id };
}

/* ------------------------------ Announcements -------------------------------- */

export function getAnnouncements(): Announcement[] {
  return clone(state.announcements).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function markAnnouncementRead(id: string): Announcement {
  const item = state.announcements.find((announcement) => announcement.id === id);
  if (!item) throw new EmployeeApiError(404, 'ANNOUNCEMENT_NOT_FOUND', 'That announcement no longer exists.');
  item.read = true;
  return clone(item);
}

/* --------------------------------- Calendar ---------------------------------- */

export function getCalendarEvents(): EmployeeCalendarEvent[] {
  const events: EmployeeCalendarEvent[] = [
    ...clone(state.holidays),
    ...clone(state.personalEvents),
    ...clone(state.meetings),
    ...clone(state.trainings),
  ];
  for (const request of state.leaveRequests) {
    if (request.status === 'Approved') {
      events.push({
        id: `leave-${request.id}`,
        title: `${request.type} leave`,
        date: request.startDate,
        endDate: request.endDate,
        type: 'leave',
        description: request.reason,
        href: '/employee/leaves',
      });
    }
  }
  for (const task of state.tasks) {
    if (task.status !== 'Completed') {
      events.push({
        id: `task-${task.id}`,
        title: `Due: ${task.title}`,
        date: task.dueDate,
        type: 'task',
        description: task.description,
        href: '/employee/tasks',
      });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/* ------------------------------- Notifications ------------------------------- */

export function getNotifications(): EmployeeNotification[] {
  return clone(state.notifications);
}

export function markNotificationRead(id: string): EmployeeNotification {
  const item = state.notifications.find((notification) => notification.id === id);
  if (!item) throw new EmployeeApiError(404, 'NOTIFICATION_NOT_FOUND', 'That notification no longer exists.');
  item.read = true;
  return clone(item);
}

export function markAllNotificationsRead(): { updated: number } {
  let updated = 0;
  for (const item of state.notifications) {
    if (!item.read) {
      item.read = true;
      updated += 1;
    }
  }
  return { updated };
}

/* ---------------------------------- Support ---------------------------------- */

export function getSupportTickets(): SupportTicket[] {
  return clone(state.tickets).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createSupportTicket(input: SupportTicketInput): SupportTicket {
  if (!input.subject?.trim()) throw new EmployeeApiError(400, 'SUBJECT_REQUIRED', 'Add a subject for your request.');
  if (!input.description?.trim() || input.description.trim().length < 10) {
    throw new EmployeeApiError(400, 'DESCRIPTION_REQUIRED', 'Describe the issue in at least 10 characters.');
  }
  const today = todayISO();
  const ticket: SupportTicket = {
    id: `SUP-${1050 + state.tickets.length}`,
    subject: input.subject.trim(),
    category: input.category,
    description: input.description.trim(),
    priority: input.priority,
    status: 'Open',
    createdAt: today,
    updatedAt: today,
    attachmentName: input.attachmentName?.trim() || undefined,
  };
  state.tickets.unshift(ticket);
  return clone(ticket);
}

/* ---------------------------------- Profile ---------------------------------- */

const EDITABLE_PROFILE_KEYS: (keyof ProfileUpdate)[] = ['personalEmail', 'phone', 'address', 'country', 'emergencyContact', 'skills'];

export function getProfile(): EmployeeProfile {
  return clone(state.profile);
}

export function updateProfile(patch: ProfileUpdate): EmployeeProfile {
  // Employment-sensitive fields are read-only for employees. Only whitelisted
  // personal fields are applied, even if a caller sends more keys.
  const allowed: ProfileUpdate = {};
  for (const key of EDITABLE_PROFILE_KEYS) {
    if (patch[key] !== undefined) {
      (allowed as Record<string, unknown>)[key] = patch[key];
    }
  }
  if (allowed.personalEmail !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(allowed.personalEmail)) {
    throw new EmployeeApiError(400, 'INVALID_EMAIL', 'Enter a valid personal email address.');
  }
  if (allowed.phone !== undefined && !/^[+0-9()\-\s]{7,20}$/.test(allowed.phone)) {
    throw new EmployeeApiError(400, 'INVALID_PHONE', 'Enter a valid phone number.');
  }
  state.profile = { ...state.profile, ...allowed };
  if (allowed.skills) state.profile.skills = allowed.skills;
  return clone(state.profile);
}

/* -------------------------------- Dashboard ---------------------------------- */

export function getRecentActivity(): EmployeeActivity[] {
  const today = todayISO();
  const activity: EmployeeActivity[] = [];
  const pendingLeave = state.leaveRequests.find((r) => r.status === 'Pending');
  if (pendingLeave) {
    activity.push({ id: 'act-leave', title: 'Leave request submitted', description: `${pendingLeave.type} leave · ${pendingLeave.days} day(s) · waiting for manager review`, time: '2h ago', type: 'leave' });
  }
  const todayAttendance = state.attendance.find((r) => r.date === today);
  if (todayAttendance?.checkIn) {
    activity.push({ id: 'act-att', title: 'Checked in', description: `Attendance recorded at ${todayAttendance.checkIn}`, time: 'Today', type: 'attendance' });
  }
  activity.push({ id: 'act-pay', title: 'Payslip available', description: 'Your latest payslip is ready in My Payroll', time: 'Yesterday', type: 'payroll' });
  const recentTaskComment = state.tasks.find((task) => task.comments.length > 0);
  if (recentTaskComment) {
    activity.push({ id: 'act-task', title: 'Task assignment updated', description: `${recentTaskComment.id} · ${recentTaskComment.title}`, time: 'Yesterday', type: 'task' });
  }
  const pendingDoc = state.documents.find((doc) => doc.status === 'Pending Review');
  if (pendingDoc) {
    activity.push({ id: 'act-doc', title: 'Document under review', description: `${pendingDoc.name} is waiting for verification`, time: '3 days ago', type: 'document' });
  }
  return activity;
}

export function getDashboardData(): EmployeeDashboardData {
  const today = getTodayAttendance();
  const tasks = getMyTasks();
  const events = getCalendarEvents();
  const todayIso = todayISO();
  return {
    attendance: today,
    attendanceSummary: getAttendanceSummary('month'),
    leaveBalances: getLeaveBalances(),
    pendingLeaveRequests: state.leaveRequests.filter((r) => r.status === 'Pending').length,
    tasks,
    upcomingEvents: events.filter((event) => event.date >= todayIso || (event.endDate ?? event.date) >= todayIso).slice(0, 7),
    recentActivity: getRecentActivity(),
    announcements: getAnnouncements().slice(0, 4),
    upcomingHolidays: state.holidays.filter((holiday) => holiday.date >= todayIso).slice(0, 3),
    nextPayrollDate: getPayrollOverview().nextPayrollDate,
  };
}
