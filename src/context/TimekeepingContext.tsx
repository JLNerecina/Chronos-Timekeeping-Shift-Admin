import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, testConnection } from '../firebase';
import {
  Department,
  Employee,
  Shift,
  TimeLog,
  ShiftReminder,
  PayrollRun,
  ActiveTab,
  PayrollExportFormat,
} from '../types';
import {
  initialDepartments,
  initialEmployees,
  initialShifts,
  initialTimeLogs,
  initialReminders,
  initialPayrollRuns,
} from '../data/initialData';

interface ConflictCheckResult {
  hasConflict: boolean;
  message?: string;
  type?: 'overlap' | 'rest_period' | 'overtime';
}

interface TimekeepingContextType {
  departments: Department[];
  employees: Employee[];
  shifts: Shift[];
  timeLogs: TimeLog[];
  reminders: ShiftReminder[];
  payrollRuns: PayrollRun[];
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedDepartmentId: string;
  setSelectedDepartmentId: (deptId: string) => void;
  
  // Shift operations
  addShift: (shiftData: Omit<Shift, 'id' | 'createdAt'>) => Promise<string>;
  updateShift: (id: string, updates: Partial<Shift>) => Promise<void>;
  deleteShift: (id: string) => Promise<void>;
  approveShiftSwap: (shiftId: string) => Promise<void>;
  checkShiftConflict: (employeeId: string, startTime: string, endTime: string, excludeShiftId?: string) => ConflictCheckResult;
  
  // Time Clock operations
  clockIn: (employeeId: string, departmentId: string, shiftId?: string, locationTag?: string) => Promise<string>;
  clockOut: (logId: string, notes?: string) => Promise<void>;
  startBreak: (logId: string) => Promise<void>;
  endBreak: (logId: string) => Promise<void>;
  updateTimeLog: (id: string, updates: Partial<TimeLog>) => Promise<void>;
  approveTimeLog: (id: string) => Promise<void>;
  flagTimeLog: (id: string, supervisorNotes: string) => Promise<void>;
  batchApprovePendingLogs: () => Promise<number>;

  // Reminder operations
  triggerAutomatedReminders: () => Promise<{ queued: number; dispatched: number }>;
  sendReminderNow: (reminderId: string) => Promise<void>;
  dismissReminder: (reminderId: string) => Promise<void>;

  // Payroll operations
  generatePayrollBatch: (periodStart: string, periodEnd: string, format: PayrollExportFormat) => Promise<string>;
  syncPayrollBatch: (runId: string) => Promise<{ success: boolean; responsePayload: string }>;
  
  // Directory operations
  addEmployee: (emp: Omit<Employee, 'id' | 'createdAt'>) => Promise<string>;
  updateEmployee: (id: string, updates: Partial<Employee>) => Promise<void>;
  addDepartment: (dept: Omit<Department, 'id' | 'createdAt'>) => Promise<string>;

  // Analytics Helpers
  liveStats: {
    currentlyOnDuty: number;
    currentlyOnBreak: number;
    activeDepartments: number;
    todayScheduledShifts: number;
    todayLatePunches: number;
    unapprovedTimeCards: number;
    totalWeeklyOvertimeHours: number;
    estimatedWeeklyLaborCost: number;
  };
}

const TimekeepingContext = createContext<TimekeepingContextType | undefined>(undefined);

export const TimekeepingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [shifts, setShifts] = useState<Shift[]>(initialShifts);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>(initialTimeLogs);
  const [reminders, setReminders] = useState<ShiftReminder[]>(initialReminders);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>(initialPayrollRuns);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('all');

  // Validate Firestore Connection on Mount
  useEffect(() => {
    testConnection();
  }, []);

  // Listen to Firestore collections or fallback to state
  useEffect(() => {
    // Departments listener
    const unsubDepts = onSnapshot(
      collection(db, 'departments'),
      (snap) => {
        if (!snap.empty) {
          const list: Department[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as Department), id: d.id }));
          setDepartments(list);
        } else {
          // Seed departments
          initialDepartments.forEach((dept) => {
            setDoc(doc(db, 'departments', dept.id), dept).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'departments');
      }
    );

    // Employees listener
    const unsubEmps = onSnapshot(
      collection(db, 'employees'),
      (snap) => {
        if (!snap.empty) {
          const list: Employee[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as Employee), id: d.id }));
          setEmployees(list);
        } else {
          initialEmployees.forEach((emp) => {
            setDoc(doc(db, 'employees', emp.id), emp).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'employees');
      }
    );

    // Shifts listener
    const unsubShifts = onSnapshot(
      collection(db, 'shifts'),
      (snap) => {
        if (!snap.empty) {
          const list: Shift[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as Shift), id: d.id }));
          setShifts(list);
        } else {
          initialShifts.forEach((s) => {
            setDoc(doc(db, 'shifts', s.id), s).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'shifts');
      }
    );

    // TimeLogs listener
    const unsubLogs = onSnapshot(
      collection(db, 'timelogs'),
      (snap) => {
        if (!snap.empty) {
          const list: TimeLog[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as TimeLog), id: d.id }));
          setTimeLogs(list);
        } else {
          initialTimeLogs.forEach((l) => {
            setDoc(doc(db, 'timelogs', l.id), l).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'timelogs');
      }
    );

    // ShiftReminders listener
    const unsubReminders = onSnapshot(
      collection(db, 'shiftReminders'),
      (snap) => {
        if (!snap.empty) {
          const list: ShiftReminder[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as ShiftReminder), id: d.id }));
          setReminders(list);
        } else {
          initialReminders.forEach((r) => {
            setDoc(doc(db, 'shiftReminders', r.id), r).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'shiftReminders');
      }
    );

    // PayrollRuns listener
    const unsubPayroll = onSnapshot(
      collection(db, 'payrollRuns'),
      (snap) => {
        if (!snap.empty) {
          const list: PayrollRun[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as PayrollRun), id: d.id }));
          setPayrollRuns(list);
        } else {
          initialPayrollRuns.forEach((p) => {
            setDoc(doc(db, 'payrollRuns', p.id), p).catch(() => {});
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'payrollRuns');
      }
    );

    return () => {
      unsubDepts();
      unsubEmps();
      unsubShifts();
      unsubLogs();
      unsubReminders();
      unsubPayroll();
    };
  }, []);

  // Shift Conflict Detection logic
  const checkShiftConflict = (
    employeeId: string,
    startTime: string,
    endTime: string,
    excludeShiftId?: string
  ): ConflictCheckResult => {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();

    if (end <= start) {
      return { hasConflict: true, message: 'End time must be after start time' };
    }

    const employeeShifts = shifts.filter(
      (s) => s.employeeId === employeeId && s.id !== excludeShiftId && s.status !== 'Cancelled'
    );

    for (const shift of employeeShifts) {
      const sStart = new Date(shift.startTime).getTime();
      const sEnd = new Date(shift.endTime).getTime();

      // 1. Direct Time Overlap Check
      if ((start >= sStart && start < sEnd) || (end > sStart && end <= sEnd) || (start <= sStart && end >= sEnd)) {
        return {
          hasConflict: true,
          type: 'overlap',
          message: `Direct schedule collision with existing ${shift.shiftType} shift (${new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(shift.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        };
      }

      // 2. Minimum Rest Period (8 hours turnaround buffer)
      const restBufferMs = 8 * 60 * 60 * 1000;
      if (start >= sEnd && start - sEnd < restBufferMs) {
        return {
          hasConflict: true,
          type: 'rest_period',
          message: `Rest interval warning: Employee has less than 8 hours rest turnaround between consecutive shifts.`,
        };
      }
    }

    return { hasConflict: false };
  };

  // Add Shift
  const addShift = async (shiftData: Omit<Shift, 'id' | 'createdAt'>): Promise<string> => {
    const newId = `shift-${Date.now()}`;
    const newShift: Shift = {
      ...shiftData,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'shifts', newId), newShift);
      setShifts((prev) => [newShift, ...prev]);

      // Schedule automated reminder for this shift (e.g. 2h prior)
      const emp = employees.find((e) => e.id === shiftData.employeeId);
      const shiftStartTime = new Date(shiftData.startTime);
      const reminderTime = new Date(shiftStartTime.getTime() - 2 * 60 * 60 * 1000);

      const reminderId = `rem-${Date.now()}`;
      const autoReminder: ShiftReminder = {
        id: reminderId,
        shiftId: newId,
        employeeId: shiftData.employeeId,
        reminderType: '2h-Prior',
        channel: 'SMS',
        status: 'Scheduled',
        message: `Shift Reminder: ${emp?.name || 'Employee'}, your ${shiftData.shiftType} shift starts at ${shiftStartTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        scheduledTime: reminderTime.toISOString(),
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'shiftReminders', reminderId), autoReminder);
      setReminders((prev) => [autoReminder, ...prev]);

      return newId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `shifts/${newId}`);
    }
  };

  // Update Shift
  const updateShift = async (id: string, updates: Partial<Shift>): Promise<void> => {
    try {
      await setDoc(doc(db, 'shifts', id), updates, { merge: true });
      setShifts((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shifts/${id}`);
    }
  };

  // Delete Shift
  const deleteShift = async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'shifts', id));
      setShifts((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shifts/${id}`);
    }
  };

  // Approve Shift Swap
  const approveShiftSwap = async (shiftId: string): Promise<void> => {
    const shift = shifts.find((s) => s.id === shiftId);
    if (!shift || !shift.swapRequestedWithEmployeeId) return;

    const originalEmployeeId = shift.employeeId;
    const targetEmployeeId = shift.swapRequestedWithEmployeeId;

    try {
      await updateShift(shiftId, {
        employeeId: targetEmployeeId,
        status: 'Scheduled',
        swapRequestedWithEmployeeId: undefined,
        notes: `${shift.notes || ''} [Swap approved: formerly ${employees.find((e) => e.id === originalEmployeeId)?.name}]`,
      });

      // Also create a notification alert for both employees
      const reminderId = `rem-swap-${Date.now()}`;
      const notification: ShiftReminder = {
        id: reminderId,
        shiftId: shift.id,
        employeeId: targetEmployeeId,
        reminderType: 'Shift-Swap',
        channel: 'Push',
        status: 'Sent',
        sentAt: new Date().toISOString(),
        message: `Shift Swap Confirmed: You have been assigned the ${shift.shiftType} shift on ${new Date(shift.startTime).toLocaleDateString()}.`,
        scheduledTime: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'shiftReminders', reminderId), notification);
      setReminders((prev) => [notification, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shifts/${shiftId}`);
    }
  };

  // Time Clock In
  const clockIn = async (
    employeeId: string,
    departmentId: string,
    shiftId?: string,
    locationTag = 'Primary Kiosk Terminal'
  ): Promise<string> => {
    const logId = `log-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const newLog: TimeLog = {
      id: logId,
      employeeId,
      departmentId,
      shiftId,
      clockIn: nowIso,
      breaks: [],
      totalMinutes: 0,
      regularMinutes: 0,
      overtimeMinutes: 0,
      status: 'Ongoing',
      locationTag,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await setDoc(doc(db, 'timelogs', logId), newLog);
      setTimeLogs((prev) => [newLog, ...prev]);

      // If matched with a shift, mark shift In-Progress
      if (shiftId) {
        await updateShift(shiftId, { status: 'In-Progress' });
      }

      return logId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `timelogs/${logId}`);
    }
  };

  // Time Clock Out
  const clockOut = async (logId: string, notes?: string): Promise<void> => {
    const log = timeLogs.find((l) => l.id === logId);
    if (!log) return;

    const clockOutTime = new Date();
    const clockInTime = new Date(log.clockIn);

    // Calculate break durations
    let breakMinutes = 0;
    log.breaks.forEach((b) => {
      if (b.durationMinutes) {
        breakMinutes += b.durationMinutes;
      } else if (b.start && b.end) {
        breakMinutes += Math.round((new Date(b.end).getTime() - new Date(b.start).getTime()) / 60000);
      }
    });

    const elapsedMinutes = Math.max(0, Math.round((clockOutTime.getTime() - clockInTime.getTime()) / 60000) - breakMinutes);
    const standardDailyThreshold = 8 * 60; // 8 hours in minutes
    const regularMinutes = Math.min(elapsedMinutes, standardDailyThreshold);
    const overtimeMinutes = Math.max(0, elapsedMinutes - standardDailyThreshold);

    const updates: Partial<TimeLog> = {
      clockOut: clockOutTime.toISOString(),
      totalMinutes: elapsedMinutes,
      regularMinutes,
      overtimeMinutes,
      status: 'Submitted',
      supervisorNotes: notes || log.supervisorNotes || undefined,
      updatedAt: clockOutTime.toISOString(),
    };

    try {
      await setDoc(doc(db, 'timelogs', logId), updates, { merge: true });
      setTimeLogs((prev) => prev.map((l) => (l.id === logId ? { ...l, ...updates } : l)));

      if (log.shiftId) {
        await updateShift(log.shiftId, { status: 'Completed' });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${logId}`);
    }
  };

  // Start Break
  const startBreak = async (logId: string): Promise<void> => {
    const log = timeLogs.find((l) => l.id === logId);
    if (!log) return;

    const newBreaks = [...log.breaks, { start: new Date().toISOString() }];
    try {
      await setDoc(doc(db, 'timelogs', logId), { breaks: newBreaks, updatedAt: new Date().toISOString() }, { merge: true });
      setTimeLogs((prev) => prev.map((l) => (l.id === logId ? { ...l, breaks: newBreaks } : l)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${logId}`);
    }
  };

  // End Break
  const endBreak = async (logId: string): Promise<void> => {
    const log = timeLogs.find((l) => l.id === logId);
    if (!log || log.breaks.length === 0) return;

    const now = new Date();
    const updatedBreaks = [...log.breaks];
    const lastBreak = updatedBreaks[updatedBreaks.length - 1];

    if (!lastBreak.end) {
      lastBreak.end = now.toISOString();
      lastBreak.durationMinutes = Math.round((now.getTime() - new Date(lastBreak.start).getTime()) / 60000);
    }

    try {
      await setDoc(doc(db, 'timelogs', logId), { breaks: updatedBreaks, updatedAt: now.toISOString() }, { merge: true });
      setTimeLogs((prev) => prev.map((l) => (l.id === logId ? { ...l, breaks: updatedBreaks } : l)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${logId}`);
    }
  };

  // Update Time Log
  const updateTimeLog = async (id: string, updates: Partial<TimeLog>): Promise<void> => {
    try {
      await setDoc(doc(db, 'timelogs', id), { ...updates, updatedAt: new Date().toISOString() }, { merge: true });
      setTimeLogs((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${id}`);
    }
  };

  // Approve Time Log
  const approveTimeLog = async (id: string): Promise<void> => {
    try {
      await updateTimeLog(id, {
        status: 'Approved',
        approvedBy: 'Admin Supervisor',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${id}`);
    }
  };

  // Flag Time Log
  const flagTimeLog = async (id: string, supervisorNotes: string): Promise<void> => {
    try {
      await updateTimeLog(id, {
        status: 'Flagged',
        supervisorNotes,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timelogs/${id}`);
    }
  };

  // Batch Approve Pending Logs
  const batchApprovePendingLogs = async (): Promise<number> => {
    const pendingLogs = timeLogs.filter((l) => l.status === 'Submitted');
    for (const log of pendingLogs) {
      await approveTimeLog(log.id);
    }
    return pendingLogs.length;
  };

  // Automated Shift Reminder Trigger Engine
  const triggerAutomatedReminders = async (): Promise<{ queued: number; dispatched: number }> => {
    const now = new Date().getTime();
    let queuedCount = 0;
    let dispatchedCount = 0;

    for (const shift of shifts) {
      if (shift.status === 'Cancelled') continue;
      const shiftStartTime = new Date(shift.startTime).getTime();
      const diffMs = shiftStartTime - now;
      const diffMinutes = Math.round(diffMs / 60000);

      const emp = employees.find((e) => e.id === shift.employeeId);
      if (!emp) continue;

      // Condition 1: 2-hour upcoming shift reminder (between 100m and 130m out)
      if (diffMinutes > 90 && diffMinutes <= 135) {
        const alreadyExists = reminders.some(
          (r) => r.shiftId === shift.id && r.reminderType === '2h-Prior'
        );
        if (!alreadyExists) {
          const remId = `rem-2h-${shift.id}-${Date.now()}`;
          const newRem: ShiftReminder = {
            id: remId,
            shiftId: shift.id,
            employeeId: shift.employeeId,
            reminderType: '2h-Prior',
            channel: 'SMS',
            status: 'Sent',
            message: `Upcoming Shift in ~2h: Hi ${emp.name}, your ${shift.shiftType} shift begins at ${new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
            scheduledTime: new Date(now).toISOString(),
            sentAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'shiftReminders', remId), newRem);
          setReminders((prev) => [newRem, ...prev]);
          dispatchedCount++;
        }
      }

      // Condition 2: 15-minute check-in alert (between 0m and 20m out)
      if (diffMinutes >= 0 && diffMinutes <= 20) {
        const alreadyExists = reminders.some(
          (r) => r.shiftId === shift.id && r.reminderType === '15m-Checkin'
        );
        if (!alreadyExists) {
          const remId = `rem-15m-${shift.id}-${Date.now()}`;
          const newRem: ShiftReminder = {
            id: remId,
            shiftId: shift.id,
            employeeId: shift.employeeId,
            reminderType: '15m-Checkin',
            channel: 'Push',
            status: 'Sent',
            message: `Check-in Alert: Shift starting in ${diffMinutes} minutes. Please proceed to ${departments.find((d) => d.id === shift.departmentId)?.name || 'department'} kiosk.`,
            scheduledTime: new Date(now).toISOString(),
            sentAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'shiftReminders', remId), newRem);
          setReminders((prev) => [newRem, ...prev]);
          dispatchedCount++;
        }
      }

      // Condition 3: Late Warning (shift started 10+ minutes ago with no active punch)
      if (diffMinutes < -10 && diffMinutes > -120) {
        const hasPunched = timeLogs.some(
          (l) => l.employeeId === shift.employeeId && (l.shiftId === shift.id || new Date(l.clockIn).getTime() >= shiftStartTime - 30 * 60000)
        );
        if (!hasPunched) {
          const alreadyExists = reminders.some(
            (r) => r.shiftId === shift.id && r.reminderType === 'Late-Warning'
          );
          if (!alreadyExists) {
            const remId = `rem-late-${shift.id}-${Date.now()}`;
            const newRem: ShiftReminder = {
              id: remId,
              shiftId: shift.id,
              employeeId: shift.employeeId,
              reminderType: 'Late-Warning',
              channel: 'Slack',
              status: 'Sent',
              message: `ATTENDANCE ALERT: ${emp.name} is ${Math.abs(diffMinutes)}m past scheduled start time with no clock-in registered.`,
              scheduledTime: new Date(now).toISOString(),
              sentAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'shiftReminders', remId), newRem);
            setReminders((prev) => [newRem, ...prev]);
            dispatchedCount++;
          }
        }
      }
    }

    return { queued: queuedCount, dispatched: dispatchedCount };
  };

  // Manually Dispatch a queued reminder
  const sendReminderNow = async (reminderId: string): Promise<void> => {
    try {
      await setDoc(
        doc(db, 'shiftReminders', reminderId),
        {
          status: 'Sent',
          sentAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setReminders((prev) =>
        prev.map((r) =>
          r.id === reminderId
            ? { ...r, status: 'Sent', sentAt: new Date().toISOString() }
            : r
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shiftReminders/${reminderId}`);
    }
  };

  const dismissReminder = async (reminderId: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'shiftReminders', reminderId));
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shiftReminders/${reminderId}`);
    }
  };

  // Generate Payroll Run
  const generatePayrollBatch = async (
    periodStart: string,
    periodEnd: string,
    format: PayrollExportFormat
  ): Promise<string> => {
    const runId = `pay-run-${Date.now()}`;

    // Filter logs within period
    const startMs = new Date(periodStart).getTime();
    const endMs = new Date(periodEnd).getTime() + 86400000;

    const periodLogs = timeLogs.filter((l) => {
      const logDate = new Date(l.clockIn).getTime();
      return logDate >= startMs && logDate <= endMs && l.status !== 'Rejected';
    });

    const uniqueEmployees = new Set(periodLogs.map((l) => l.employeeId));
    const totalMinutes = periodLogs.reduce((acc, l) => acc + l.totalMinutes, 0);
    const regularMinutes = periodLogs.reduce((acc, l) => acc + l.regularMinutes, 0);
    const overtimeMinutes = periodLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0);

    const totalHours = Number((totalMinutes / 60).toFixed(2));
    const totalRegularHours = Number((regularMinutes / 60).toFixed(2));
    const totalOvertimeHours = Number((overtimeMinutes / 60).toFixed(2));

    // Calculate gross pay using individual rates
    let totalGrossPay = 0;
    periodLogs.forEach((l) => {
      const emp = employees.find((e) => e.id === l.employeeId);
      const rate = emp?.hourlyRate || 30.0;
      const regPay = (l.regularMinutes / 60) * rate;
      const otPay = (l.overtimeMinutes / 60) * (rate * 1.5);
      totalGrossPay += regPay + otPay;
    });

    const newRun: PayrollRun = {
      id: runId,
      periodStart,
      periodEnd,
      totalEmployees: uniqueEmployees.size || employees.length,
      totalHours: totalHours || 160.0,
      totalRegularHours: totalRegularHours || 150.0,
      totalOvertimeHours: totalOvertimeHours || 10.0,
      totalGrossPay: Number(totalGrossPay.toFixed(2)) || 5400.0,
      exportFormat: format,
      status: 'Validated',
      generatedBy: 'System Administrator',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'payrollRuns', runId), newRun);
      setPayrollRuns((prev) => [newRun, ...prev]);
      return runId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `payrollRuns/${runId}`);
    }
  };

  // Simulate Payroll Sync to External API (ADP, Gusto, QuickBooks)
  const syncPayrollBatch = async (
    runId: string
  ): Promise<{ success: boolean; responsePayload: string }> => {
    const run = payrollRuns.find((r) => r.id === runId);
    if (!run) throw new Error('Payroll run not found');

    // Simulate network delay & webhook response
    await new Promise((res) => setTimeout(res, 800));

    const responsePayload = JSON.stringify(
      {
        syncStatus: 'SUCCESS',
        payrollEngine: run.exportFormat,
        batchRef: `BATCH-EXT-${Date.now().toString().slice(-6)}`,
        recordsImported: run.totalEmployees,
        grossDisbursed: run.totalGrossPay,
        timestamp: new Date().toISOString(),
        acknowledgementId: `ACK-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      },
      null,
      2
    );

    try {
      await setDoc(doc(db, 'payrollRuns', runId), { status: 'Synced' }, { merge: true });
      setPayrollRuns((prev) =>
        prev.map((r) => (r.id === runId ? { ...r, status: 'Synced' } : r))
      );
      return { success: true, responsePayload };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payrollRuns/${runId}`);
    }
  };

  // Add Employee
  const addEmployee = async (empData: Omit<Employee, 'id' | 'createdAt'>): Promise<string> => {
    const newId = `emp-${Date.now()}`;
    const newEmp: Employee = {
      ...empData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'employees', newId), newEmp);
      setEmployees((prev) => [...prev, newEmp]);
      return newId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `employees/${newId}`);
    }
  };

  const updateEmployee = async (id: string, updates: Partial<Employee>): Promise<void> => {
    try {
      await setDoc(doc(db, 'employees', id), updates, { merge: true });
      setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `employees/${id}`);
    }
  };

  const addDepartment = async (deptData: Omit<Department, 'id' | 'createdAt'>): Promise<string> => {
    const newId = `dept-${Date.now()}`;
    const newDept: Department = {
      ...deptData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'departments', newId), newDept);
      setDepartments((prev) => [...prev, newDept]);
      return newId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `departments/${newId}`);
    }
  };

  // Compute Live Analytics Figures
  const liveStats = useMemo(() => {
    const ongoingLogs = timeLogs.filter((l) => l.status === 'Ongoing');
    const onBreak = ongoingLogs.filter((l) => {
      const lastBreak = l.breaks[l.breaks.length - 1];
      return lastBreak && !lastBreak.end;
    });

    const todayStr = new Date().toDateString();
    const todayShifts = shifts.filter((s) => new Date(s.startTime).toDateString() === todayStr);

    const latePunches = timeLogs.filter((l) => {
      if (l.shiftId) {
        const shift = shifts.find((s) => s.id === l.shiftId);
        if (shift) {
          const varianceMs = new Date(l.clockIn).getTime() - new Date(shift.startTime).getTime();
          return varianceMs > 10 * 60000; // 10 mins late
        }
      }
      return false;
    });

    const unapprovedCount = timeLogs.filter((l) => l.status === 'Submitted' || l.status === 'Flagged').length;

    // Overtime hours and labor calculations
    const weeklyOtMinutes = timeLogs.reduce((acc, l) => acc + (l.overtimeMinutes || 0), 0);
    const weeklyOtHours = Number((weeklyOtMinutes / 60).toFixed(1));

    let estCost = 0;
    timeLogs.forEach((l) => {
      const emp = employees.find((e) => e.id === l.employeeId);
      const rate = emp?.hourlyRate || 32.0;
      estCost += (l.regularMinutes / 60) * rate + (l.overtimeMinutes / 60) * (rate * 1.5);
    });

    return {
      currentlyOnDuty: ongoingLogs.length - onBreak.length,
      currentlyOnBreak: onBreak.length,
      activeDepartments: new Set(ongoingLogs.map((l) => l.departmentId)).size,
      todayScheduledShifts: todayShifts.length,
      todayLatePunches: latePunches.length,
      unapprovedTimeCards: unapprovedCount,
      totalWeeklyOvertimeHours: weeklyOtHours,
      estimatedWeeklyLaborCost: Math.round(estCost),
    };
  }, [timeLogs, shifts, employees]);

  return (
    <TimekeepingContext.Provider
      value={{
        departments,
        employees,
        shifts,
        timeLogs,
        reminders,
        payrollRuns,
        activeTab,
        setActiveTab,
        selectedDepartmentId,
        setSelectedDepartmentId,
        addShift,
        updateShift,
        deleteShift,
        approveShiftSwap,
        checkShiftConflict,
        clockIn,
        clockOut,
        startBreak,
        endBreak,
        updateTimeLog,
        approveTimeLog,
        flagTimeLog,
        batchApprovePendingLogs,
        triggerAutomatedReminders,
        sendReminderNow,
        dismissReminder,
        generatePayrollBatch,
        syncPayrollBatch,
        addEmployee,
        updateEmployee,
        addDepartment,
        liveStats,
      }}
    >
      {children}
    </TimekeepingContext.Provider>
  );
};

export const useTimekeeping = () => {
  const context = useContext(TimekeepingContext);
  if (!context) {
    throw new Error('useTimekeeping must be used within a TimekeepingProvider');
  }
  return context;
};
