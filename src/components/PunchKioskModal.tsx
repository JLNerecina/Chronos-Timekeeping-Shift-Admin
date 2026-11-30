import React, { useState, useEffect } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import {
  Clock,
  Coffee,
  CheckCircle2,
  X,
  MapPin,
  Play,
  Square,
  AlertCircle,
  Calendar,
  Info,
} from 'lucide-react';

interface PunchKioskModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PunchKioskModal: React.FC<PunchKioskModalProps> = ({ isOpen, onClose }) => {
  const {
    employees,
    departments,
    shifts,
    timeLogs,
    clockIn,
    clockOut,
    startBreak,
    endBreak,
  } = useTimekeeping();

  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [selectedLocation, setSelectedLocation] = useState<string>('Terminal A - Main Entrance');
  const [clockOutNotes, setClockOutNotes] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Live timer tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === selectedEmpId);
  const selectedDept = departments.find((d) => d.id === selectedEmp?.departmentId);

  // Check if employee has an active time log
  const activeLog = timeLogs.find(
    (l) => l.employeeId === selectedEmpId && l.status === 'Ongoing'
  );

  // Check if active log is on break
  const isOnBreak = activeLog && activeLog.breaks.length > 0 && !activeLog.breaks[activeLog.breaks.length - 1].end;

  // Check today's shift for this employee
  const todayStr = currentTime.toDateString();
  const scheduledShift = shifts.find(
    (s) => s.employeeId === selectedEmpId && new Date(s.startTime).toDateString() === todayStr && s.status !== 'Cancelled'
  );

  // Calculate elapsed time if active
  let elapsedMinutes = 0;
  if (activeLog) {
    elapsedMinutes = Math.max(0, Math.round((currentTime.getTime() - new Date(activeLog.clockIn).getTime()) / 60000));
  }

  const handleClockIn = async () => {
    if (!selectedEmp) return;
    try {
      await clockIn(selectedEmp.id, selectedEmp.departmentId, scheduledShift?.id, selectedLocation);
      setActionMessage(`Clock-in registered for ${selectedEmp.name} at ${currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClockOut = async () => {
    if (!activeLog) return;
    try {
      await clockOut(activeLog.id, clockOutNotes.trim() || undefined);
      setActionMessage(`Shift completed and logged for ${selectedEmp?.name || 'Staff'}.`);
      setClockOutNotes('');
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartBreak = async () => {
    if (!activeLog) return;
    try {
      await startBreak(activeLog.id);
      setActionMessage(`Break period started.`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEndBreak = async () => {
    if (!activeLog) return;
    try {
      await endBreak(activeLog.id);
      setActionMessage(`Break ended. Resumed on duty.`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const locationOptions = [
    'Terminal A - Main Entrance Kiosk',
    'Terminal B - Emergency Care Bay 3',
    'Terminal C - Logistics Dock Door 4',
    'Terminal D - Engineering NOC Room',
    'Terminal E - Patient Access Center',
    'Mobile Geofence Punch (Verified GPS)',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-900 dark:text-white" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Digital Time Clock & Punch Kiosk
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Digital Clock & Date */}
        <div className="p-4 bg-slate-950 text-white rounded-xl text-center space-y-1 shadow-inner">
          <div className="text-3xl font-mono font-bold tracking-tight text-white tabular-nums">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {currentTime.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {actionMessage && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Employee Selection */}
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Select Staff Member
            </label>
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-sm"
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

          {/* Employee Status Card */}
          {selectedEmp && (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700/60 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0">
                {selectedEmp.avatarUrl ? (
                  <img
                    src={selectedEmp.avatarUrl}
                    alt={selectedEmp.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                    {selectedEmp.name[0]}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                    {selectedEmp.name}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    ${selectedEmp.hourlyRate.toFixed(2)}/hr
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {selectedDept?.name} · {selectedEmp.role}
                </div>
              </div>
            </div>
          )}

          {/* Matched Scheduled Shift Info */}
          {scheduledShift ? (
            <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Scheduled Shift Found: {scheduledShift.shiftType}
                </span>
                <div className="text-slate-500 mt-0.5 font-mono tabular-nums">
                  {new Date(scheduledShift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(scheduledShift.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({scheduledShift.breakDurationMinutes}m break)
                </div>
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 italic">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              <span>No scheduled shift planned for today. Will register as an unscheduled punch.</span>
            </div>
          )}

          {/* Terminal Location */}
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Terminal Station / Location Tag
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* If Active Clock-In, Show Elapsed Time & Controls */}
          {activeLog ? (
            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Currently Clocked In</span>
                  </span>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                    Clocked in at {new Date(activeLog.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {Math.floor(elapsedMinutes / 60)}h {elapsedMinutes % 60}m
                  </div>
                  <span className="text-[10px] text-slate-500">elapsed</span>
                </div>
              </div>

              {/* Break and Clock Out Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                {isOnBreak ? (
                  <button
                    onClick={handleEndBreak}
                    className="py-2.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Coffee className="w-3.5 h-3.5" />
                    <span>End Break & Resume</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartBreak}
                    className="py-2.5 px-3 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Coffee className="w-3.5 h-3.5" />
                    <span>Take Break</span>
                  </button>
                )}

                <button
                  onClick={handleClockOut}
                  className="py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Clock Out</span>
                </button>
              </div>

              {/* Optional Departure Note */}
              <div>
                <input
                  type="text"
                  placeholder="Optional shift handover notes..."
                  value={clockOutNotes}
                  onChange={(e) => setClockOutNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>
            </div>
          ) : (
            <div className="pt-2">
              <button
                onClick={handleClockIn}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>CLOCK IN NOW</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            Close Kiosk
          </button>
        </div>
      </div>
    </div>
  );
};
