export type DepartmentCode = 'MED' | 'LOG' | 'ENG' | 'GUEST' | 'SEC' | 'FIN';

export interface Department {
  id: string;
  name: string;
  code: string;
  color: string;
  targetStaffing: number;
  hourlyBudget: number;
  createdAt: string;
}

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Per-Diem';
export type EmployeeStatus = 'Active' | 'On Leave' | 'Suspended';

export interface Employee {
  id: string;
  name: string;
  email: string;
  departmentId: string;
  role: string;
  hourlyRate: number;
  employmentType: EmploymentType;
  phone: string;
  status: EmployeeStatus;
  avatarUrl?: string;
  createdAt: string;
}

export type ShiftType = 'Morning' | 'Afternoon' | 'Graveyard' | 'Split' | 'On-Call' | 'Weekend Surge';
export type ShiftStatus = 'Scheduled' | 'In-Progress' | 'Completed' | 'Cancelled' | 'Swap-Requested';

export interface Shift {
  id: string;
  employeeId: string;
  departmentId: string;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  shiftType: ShiftType;
  status: ShiftStatus;
  breakDurationMinutes: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  swapRequestedWithEmployeeId?: string;
}

export interface BreakRecord {
  start: string;
  end?: string;
  durationMinutes?: number;
}

export type TimeLogStatus = 'Ongoing' | 'Submitted' | 'Approved' | 'Flagged' | 'Rejected';

export interface TimeLog {
  id: string;
  employeeId: string;
  shiftId?: string;
  departmentId: string;
  clockIn: string; // ISO
  clockOut?: string; // ISO or undefined
  breaks: BreakRecord[];
  totalMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  status: TimeLogStatus;
  supervisorNotes?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
  // Geofence or location flag
  locationTag?: string;
}

export type ReminderType = '24h-Prior' | '2h-Prior' | '15m-Checkin' | 'Late-Warning' | 'Overtime-Alert' | 'Shift-Swap';
export type DeliveryChannel = 'SMS' | 'Email' | 'Push' | 'Slack';
export type ReminderStatus = 'Scheduled' | 'Sent' | 'Failed' | 'Acknowledged';

export interface ShiftReminder {
  id: string;
  shiftId: string;
  employeeId: string;
  reminderType: ReminderType;
  channel: DeliveryChannel;
  status: ReminderStatus;
  message: string;
  scheduledTime: string;
  sentAt?: string;
  createdAt: string;
}

export type PayrollExportFormat = 'ADP-Workforce-Now' | 'Gusto' | 'QuickBooks-Payroll' | 'Paychex-Flex' | 'Universal-CSV';
export type PayrollRunStatus = 'Draft' | 'Validated' | 'Exported' | 'Synced';

export interface PayrollRun {
  id: string;
  periodStart: string;
  periodEnd: string;
  totalEmployees: number;
  totalHours: number;
  totalRegularHours: number;
  totalOvertimeHours: number;
  totalGrossPay: number;
  exportFormat: PayrollExportFormat;
  status: PayrollRunStatus;
  generatedBy?: string;
  createdAt: string;
}

export type ActiveTab = 'overview' | 'schedule' | 'timelogs' | 'analytics' | 'reminders' | 'payroll' | 'roster';
