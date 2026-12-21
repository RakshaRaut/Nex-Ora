/* ------------------------------ Employee profile ----------------------------- */

export type EmployeeStatus = 'Active' | 'On leave' | 'Probation' | 'Inactive';

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface SkillItem {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface CertificationItem {
  name: string;
  issuer: string;
  issued: string;
  expires?: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  grade: string;
}

export interface TrainingItem {
  title: string;
  provider: string;
  completed: string;
  hours: number;
}

export interface ExperienceItem {
  company: string;
  role: string;
  from: string;
  to: string;
}

export interface EmployeeProfile {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  avatar?: string;
  workEmail: string;
  workPhone: string;
  personalEmail: string;
  phone: string;
  dateOfBirth: string;
  gender?: string;
  address: string;
  country: string;
  department: string;
  designation: string;
  employmentType: string;
  joined: string;
  manager: string;
  managerEmail: string;
  location: string;
  status: EmployeeStatus;
  emergencyContact: EmergencyContact;
  skills: SkillItem[];
  certifications: CertificationItem[];
  education: EducationItem[];
  training: TrainingItem[];
  experience: ExperienceItem[];
}

export interface ProfileUpdate {
  personalEmail?: string;
  phone?: string;
  address?: string;
  country?: string;
  emergencyContact?: EmergencyContact;
  skills?: SkillItem[];
}

/* -------------------------------- Attendance --------------------------------- */

export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Leave' | 'Holiday' | 'Weekend' | 'Remote' | 'Not marked';

export interface AttendanceRecord {
  id: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  hours: number;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceSummary {
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  lateArrivals: number;
  leaveDays: number;
  totalHours: number;
  attendancePercent: number;
}

export interface TodayAttendance {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  hours: number;
  status: AttendanceStatus;
  canCheckIn: boolean;
  canCheckOut: boolean;
  canRequestCorrection: boolean;
}

/* ---------------------------------- Leave ------------------------------------ */

export type LeaveType = 'Annual' | 'Sick' | 'Casual' | 'Unpaid' | 'Parental';
export type LeaveStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface LeaveBalance {
  type: LeaveType;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface LeaveApprovalStep {
  label: string;
  actor: string;
  date?: string;
  state: 'done' | 'current' | 'upcoming' | 'rejected';
  comment?: string;
}

export interface LeaveRequestItem {
  id: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  submittedAt: string;
  reason: string;
  contactDuringLeave?: string;
  documentName?: string;
  status: LeaveStatus;
  approval: LeaveApprovalStep[];
  managerComment?: string;
}

export interface LeaveApplicationInput {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  contactDuringLeave?: string;
  documentName?: string;
}

/* --------------------------------- Payroll ----------------------------------- */

export interface PayslipLine {
  label: string;
  amount: number;
}

export type PaymentStatus = 'Paid' | 'Processing' | 'Pending';

export interface Payslip {
  id: string;
  employeeId: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  basic: number;
  allowances: PayslipLine[];
  bonuses: number;
  otherEarnings: number;
  deductions: PayslipLine[];
  gross: number;
  totalDeductions: number;
  net: number;
  paymentDate: string;
  status: PaymentStatus;
}

export interface PayrollOverview {
  employeeId: string;
  currency: string;
  basicSalary: number;
  totalAllowances: number;
  grossMonthly: number;
  nextPayrollDate: string;
  paymentStatus: PaymentStatus;
  ytdEarnings: number;
  ytdDeductions: number;
  latestPayslipId: string;
}

/* ---------------------------------- Tasks ------------------------------------ */

export type TaskStatus = 'To Do' | 'In Progress' | 'Under Review' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TaskComment {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  size: string;
}

export interface EmployeeTask {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  assignedBy: string;
  createdDate: string;
  dueDate: string;
  status: TaskStatus;
  progress: number;
  comments: TaskComment[];
  attachments: TaskAttachment[];
}

/* -------------------------------- Documents ---------------------------------- */

export type DocumentCategory =
  | 'Employment Documents'
  | 'Identification Documents'
  | 'Contracts'
  | 'Certificates'
  | 'Educational Documents'
  | 'Training Certificates'
  | 'Payslips'
  | 'Other Documents';

export type DocumentStatus = 'Pending Review' | 'Verified' | 'Rejected' | 'Expired';

export interface EmployeeDocument {
  id: string;
  name: string;
  category: DocumentCategory;
  uploadedAt: string;
  expiryDate: string | null;
  status: DocumentStatus;
  size: string;
  mimeType: string;
  uploadedBy: 'employee' | 'hr';
  canDelete: boolean;
}

export interface DocumentUploadInput {
  name: string;
  category: DocumentCategory;
  size?: string;
  mimeType?: string;
  expiryDate?: string | null;
}

/* ------------------------------ Announcements -------------------------------- */

export type AnnouncementCategory =
  | 'General'
  | 'HR'
  | 'Policy Updates'
  | 'Events'
  | 'Holidays'
  | 'Training'
  | 'Emergency';

export type AnnouncementPriority = 'Normal' | 'Important' | 'Urgent';

export interface AnnouncementAttachment {
  name: string;
  size: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  publishedBy: string;
  publishedAt: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  attachments: AnnouncementAttachment[];
  read: boolean;
}

/* --------------------------------- Calendar ---------------------------------- */

export type CalendarEventType = 'personal' | 'holiday' | 'leave' | 'task' | 'meeting' | 'training' | 'deadline';

export interface EmployeeCalendarEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  time?: string;
  type: CalendarEventType;
  location?: string;
  description?: string;
  href?: string;
}

/* ------------------------------- Notifications ------------------------------- */

export type EmployeeNotificationCategory =
  | 'Attendance'
  | 'Leave'
  | 'Payroll'
  | 'Tasks'
  | 'Announcements'
  | 'Documents'
  | 'Meetings'
  | 'System';

export interface EmployeeNotification {
  id: string;
  title: string;
  body: string;
  category: EmployeeNotificationCategory;
  time: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

/* --------------------------------- Support ----------------------------------- */

export type TicketStatus = 'Open' | 'In Progress' | 'Waiting for Response' | 'Resolved' | 'Closed';
export type TicketCategory = 'HR' | 'Payroll' | 'Attendance' | 'IT' | 'General';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface SupportTicket {
  id: string;
  subject: string;
  category: TicketCategory;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  attachmentName?: string;
}

export interface SupportTicketInput {
  subject: string;
  category: TicketCategory;
  description: string;
  priority: TicketPriority;
  attachmentName?: string;
}

/* -------------------------------- Activity ----------------------------------- */

export type EmployeeActivityType = 'leave' | 'attendance' | 'payroll' | 'task' | 'document' | 'announcement';

export interface EmployeeActivity {
  id: string;
  title: string;
  description: string;
  time: string;
  type: EmployeeActivityType;
}

export interface EmployeeDashboardData {
  attendance: TodayAttendance;
  attendanceSummary: AttendanceSummary;
  leaveBalances: LeaveBalance[];
  pendingLeaveRequests: number;
  tasks: EmployeeTask[];
  upcomingEvents: EmployeeCalendarEvent[];
  recentActivity: EmployeeActivity[];
  announcements: Announcement[];
  upcomingHolidays: EmployeeCalendarEvent[];
  nextPayrollDate: string;
}
