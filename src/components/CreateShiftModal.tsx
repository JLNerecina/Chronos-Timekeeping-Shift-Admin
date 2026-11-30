import React, { useState, useEffect } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { ShiftType } from '../types';
import {
  Calendar,
  Clock,
  AlertTriangle,
  X,
  Check,
  User,
  Building,
  Info,
} from 'lucide-react';

interface CreateShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateShiftModal: React.FC<CreateShiftModalProps> = ({ isOpen, onClose }) => {
  const {
    employees,
    departments,
    addShift,
    checkShiftConflict,
  } = useTimekeeping();

  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [selectedDeptId, setSelectedDeptId] = useState<string>(employees[0]?.departmentId || departments[0]?.id || '');
  const [shiftType, setShiftType] = useState<ShiftType>('Morning');
  
  // Format current date for datetime-local
  const today = new Date();
  const formatInputDateTime = (d: Date) => {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const defaultStart = new Date(today);
  defaultStart.setHours(7, 0, 0, 0);
  const defaultEnd = new Date(today);
  defaultEnd.setHours(15, 30, 0, 0);

  const [startTime, setStartTime] = useState<string>(formatInputDateTime(defaultStart));
  const [endTime, setEndTime] = useState<string>(formatInputDateTime(defaultEnd));
  const [breakDuration, setBreakDuration] = useState<number>(30);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // Sync department with employee when employee selection changes
  const handleEmployeeChange = (empId: string) => {
    setSelectedEmpId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setSelectedDeptId(emp.departmentId);
    }
  };

  // Adjust default hours when shift type changes
  const handleShiftTypeChange = (type: ShiftType) => {
    setShiftType(type);
    const s = new Date(startTime);
    const e = new Date(startTime);

    if (type === 'Morning') {
      s.setHours(7, 0, 0, 0);
      e.setHours(15, 30, 0, 0);
      setBreakDuration(30);
    } else if (type === 'Afternoon') {
      s.setHours(14, 0, 0, 0);
      e.setHours(22, 30, 0, 0);
      setBreakDuration(30);
    } else if (type === 'Graveyard') {
      s.setHours(19, 0, 0, 0);
      // next morning
      e.setDate(e.getDate() + 1);
      e.setHours(7, 30, 0, 0);
      setBreakDuration(45);
    } else if (type === 'Split') {
      s.setHours(7, 30, 0, 0);
      e.setHours(19, 30, 0, 0);
      setBreakDuration(180); // 3 hour break in split shift
    } else if (type === 'On-Call') {
      s.setHours(18, 0, 0, 0);
      e.setDate(e.getDate() + 1);
      e.setHours(6, 0, 0, 0);
      setBreakDuration(60);
    } else if (type === 'Weekend Surge') {
      s.setHours(8, 0, 0, 0);
      e.setHours(20, 0, 0, 0);
      setBreakDuration(60);
    }

    setStartTime(formatInputDateTime(s));
    setEndTime(formatInputDateTime(e));
  };

  // Live conflict evaluation
  useEffect(() => {
    if (selectedEmpId && startTime && endTime) {
      const conflict = checkShiftConflict(
        selectedEmpId,
        new Date(startTime).toISOString(),
        new Date(endTime).toISOString()
      );
      if (conflict.hasConflict) {
        setConflictWarning(conflict.message || 'Schedule conflict detected');
      } else {
        setConflictWarning(null);
      }
    }
  }, [selectedEmpId, startTime, endTime, checkShiftConflict]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId || !selectedDeptId) return;

    setIsSubmitting(true);
    try {
      await addShift({
        employeeId: selectedEmpId,
        departmentId: selectedDeptId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        shiftType,
        status: 'Scheduled',
        breakDurationMinutes: Number(breakDuration) || 0,
        notes: notes.trim() || undefined,
        createdBy: 'Admin Scheduler',
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedEmp = employees.find((e) => e.id === selectedEmpId);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Schedule New Shift
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign staff to complex multi-department shift blocks
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conflict Warning Alert */}
        {conflictWarning && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Conflict Alert: </span>
              <span>{conflictWarning}</span>
            </div>
          </div>
        )}

        <div className="space-y-3 text-xs">
          {/* Employee Selection */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Employee
            </label>
            <select
              value={selectedEmpId}
              onChange={(e) => handleEmployeeChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {employees.map((emp) => {
                const dept = departments.find((d) => d.id === emp.departmentId);
                return (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {emp.role} ({dept?.code})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Department & Shift Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Department
              </label>
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Shift Type
              </label>
              <select
                value={shiftType}
                onChange={(e) => handleShiftTypeChange(e.target.value as ShiftType)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-medium"
              >
                <option value="Morning">Morning Shift (07:00 - 15:30)</option>
                <option value="Afternoon">Afternoon Shift (14:00 - 22:30)</option>
                <option value="Graveyard">Graveyard / Overnight (19:00 - 07:30)</option>
                <option value="Split">Split Shift (Morning + Evening)</option>
                <option value="On-Call">On-Call Standby Coverage</option>
                <option value="Weekend Surge">Weekend Surge (12-Hour)</option>
              </select>
            </div>
          </div>

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                Start Datetime
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                End Datetime
              </label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Break Duration */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Scheduled Unpaid Break (Minutes)
            </label>
            <input
              type="number"
              min="0"
              step="5"
              value={breakDuration}
              onChange={(e) => setBreakDuration(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Station Instructions / Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Lead triage bay 3, handle medication dispatch..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[11px] text-slate-400">
            Automated SMS reminder will be queued 2h prior to start.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-white dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-xs"
            >
              {isSubmitting ? 'Scheduling...' : 'Confirm & Schedule Shift'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
