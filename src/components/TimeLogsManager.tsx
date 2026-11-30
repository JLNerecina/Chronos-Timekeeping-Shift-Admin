import React, { useState } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { TimeLog, TimeLogStatus } from '../types';
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  FileCheck,
  Search,
  Filter,
  Check,
  X,
  Edit3,
  Coffee,
  MapPin,
  Calendar,
} from 'lucide-react';

interface TimeLogsManagerProps {
  onOpenKiosk: () => void;
}

export const TimeLogsManager: React.FC<TimeLogsManagerProps> = ({ onOpenKiosk }) => {
  const {
    timeLogs,
    employees,
    departments,
    shifts,
    approveTimeLog,
    flagTimeLog,
    batchApprovePendingLogs,
    updateTimeLog,
    selectedDepartmentId,
    setSelectedDepartmentId,
  } = useTimekeeping();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingLog, setEditingLog] = useState<TimeLog | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editClockIn, setEditClockIn] = useState('');
  const [editClockOut, setEditClockOut] = useState('');
  const [flagReason, setFlagReason] = useState('');
  const [flaggingLogId, setFlaggingLogId] = useState<string | null>(null);
  const [isBatchApproving, setIsBatchApproving] = useState(false);

  // Filter logs
  const filteredLogs = timeLogs.filter((log) => {
    if (selectedDepartmentId !== 'all' && log.departmentId !== selectedDepartmentId) {
      return false;
    }
    if (statusFilter !== 'all' && log.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const emp = employees.find((e) => e.id === log.employeeId);
      const query = searchQuery.toLowerCase();
      const matchEmp = emp?.name.toLowerCase().includes(query) || emp?.role.toLowerCase().includes(query);
      const matchNotes = log.supervisorNotes?.toLowerCase().includes(query) || log.locationTag?.toLowerCase().includes(query);
      if (!matchEmp && !matchNotes) return false;
    }
    return true;
  });

  const submittedCount = timeLogs.filter((l) => l.status === 'Submitted').length;

  const handleOpenEdit = (log: TimeLog) => {
    setEditingLog(log);
    setEditNotes(log.supervisorNotes || '');
    setEditClockIn(new Date(log.clockIn).toISOString().slice(0, 16));
    setEditClockOut(log.clockOut ? new Date(log.clockOut).toISOString().slice(0, 16) : '');
  };

  const handleSaveEdit = async () => {
    if (!editingLog) return;
    const inDate = new Date(editClockIn);
    const outDate = editClockOut ? new Date(editClockOut) : undefined;

    let totalMins = editingLog.totalMinutes;
    let regMins = editingLog.regularMinutes;
    let otMins = editingLog.overtimeMinutes;

    if (outDate) {
      const elapsed = Math.max(0, Math.round((outDate.getTime() - inDate.getTime()) / 60000));
      totalMins = elapsed;
      regMins = Math.min(elapsed, 480);
      otMins = Math.max(0, elapsed - 480);
    }

    await updateTimeLog(editingLog.id, {
      clockIn: inDate.toISOString(),
      clockOut: outDate ? outDate.toISOString() : undefined,
      supervisorNotes: editNotes,
      totalMinutes: totalMins,
      regularMinutes: regMins,
      overtimeMinutes: otMins,
    });
    setEditingLog(null);
  };

  const handleSaveFlag = async () => {
    if (!flaggingLogId || !flagReason.trim()) return;
    await flagTimeLog(flaggingLogId, flagReason.trim());
    setFlaggingLogId(null);
    setFlagReason('');
  };

  const handleBatchApprove = async () => {
    setIsBatchApproving(true);
    await batchApprovePendingLogs();
    setIsBatchApproving(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Left Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Department filter */}
          <select
            value={selectedDepartmentId}
            onChange={(e) => setSelectedDepartmentId(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="Submitted">Submitted (Pending Review)</option>
            <option value="Approved">Approved</option>
            <option value="Flagged">Flagged</option>
            <option value="Ongoing">Ongoing (Clocked In)</option>
          </select>

          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search timecard or staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden w-48"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {submittedCount > 0 && (
            <button
              onClick={handleBatchApprove}
              disabled={isBatchApproving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isBatchApproving ? 'Approving...' : `Approve ${submittedCount} Pending`}</span>
            </button>
          )}

          <button
            onClick={onOpenKiosk}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Digital Punch Kiosk</span>
          </button>
        </div>
      </div>

      {/* Timecards Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Employee & Role</th>
                <th className="py-3 px-4 font-medium">Department</th>
                <th className="py-3 px-4 font-medium">Clock In / Out</th>
                <th className="py-3 px-4 font-medium">Breaks</th>
                <th className="py-3 px-4 font-medium">Hours Math</th>
                <th className="py-3 px-4 font-medium">Variance & Notes</th>
                <th className="py-3 px-4 font-medium">Approval</th>
                <th className="py-3 px-4 font-medium text-right">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No time logs match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const emp = employees.find((e) => e.id === log.employeeId);
                  const dept = departments.find((d) => d.id === log.departmentId);
                  const shift = shifts.find((s) => s.id === log.shiftId);
                  const inDate = new Date(log.clockIn);
                  const outDate = log.clockOut ? new Date(log.clockOut) : null;

                  // Variance calculation against scheduled shift start
                  let varianceText = 'On schedule';
                  let isTardy = false;
                  if (shift) {
                    const scheduledStart = new Date(shift.startTime).getTime();
                    const diffMins = Math.round((inDate.getTime() - scheduledStart) / 60000);
                    if (diffMins > 10) {
                      varianceText = `+${diffMins}m late arrival`;
                      isTardy = true;
                    } else if (diffMins < -5) {
                      varianceText = `${Math.abs(diffMins)}m early punch`;
                    }
                  }

                  const totalHoursDec = (log.totalMinutes / 60).toFixed(2);
                  const regHoursDec = (log.regularMinutes / 60).toFixed(2);
                  const otHoursDec = (log.overtimeMinutes / 60).toFixed(2);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      {/* Employee */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {emp?.name || 'Unknown Staff'}
                        </div>
                        <div className="text-[11px] text-slate-400">{emp?.role}</div>
                      </td>

                      {/* Department */}
                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-600 dark:text-slate-300 font-medium">
                          {dept?.code}
                        </span>
                        <div className="text-[11px] text-slate-400">{dept?.name}</div>
                      </td>

                      {/* Clock In / Out */}
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div className="flex items-center gap-1.5 text-slate-900 dark:text-white">
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">IN</span>
                          <span>{inDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="text-rose-500 font-medium">OUT</span>
                          <span>
                            {outDate ? outDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Active on duty'}
                          </span>
                        </div>
                      </td>

                      {/* Breaks */}
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {log.breaks.length === 0 ? (
                          <span className="text-slate-400">None</span>
                        ) : (
                          <div className="flex items-center gap-1 text-[11px]">
                            <Coffee className="w-3 h-3 text-amber-500" />
                            <span>{log.breaks.length} break ({log.breaks.reduce((acc, b) => acc + (b.durationMinutes || 0), 0)}m)</span>
                          </div>
                        )}
                      </td>

                      {/* Hours Math */}
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {totalHoursDec} hrs
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>Reg: {regHoursDec}</span>
                          {log.overtimeMinutes > 0 && (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">
                              OT: +{otHoursDec}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Variance & Notes */}
                      <td className="py-3 px-4">
                        <div className={`text-[11px] font-medium ${isTardy ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}`}>
                          {varianceText}
                        </div>
                        {log.supervisorNotes && (
                          <div className="text-[11px] text-slate-400 max-w-[180px] truncate mt-0.5">
                            {log.supervisorNotes}
                          </div>
                        )}
                      </td>

                      {/* Approval Status */}
                      <td className="py-3 px-4">
                        {log.status === 'Approved' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Approved</span>
                          </span>
                        ) : log.status === 'Flagged' ? (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Flagged</span>
                          </span>
                        ) : log.status === 'Ongoing' ? (
                          <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-medium text-[11px]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Ongoing</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium text-[11px]">
                            <span>Pending Audit</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {log.status !== 'Approved' && (
                            <button
                              onClick={() => approveTimeLog(log.id)}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition-colors"
                              title="Approve Timecard"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {log.status !== 'Flagged' && (
                            <button
                              onClick={() => setFlaggingLogId(log.id)}
                              className="p-1 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded transition-colors"
                              title="Flag Variance"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenEdit(log)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors"
                            title="Edit Timestamps & Notes"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Punch Modal */}
      {editingLog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Supervisor Audit: Adjust Punch
              </h3>
              <button onClick={() => setEditingLog(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">
                  Clock In Timestamp
                </label>
                <input
                  type="datetime-local"
                  value={editClockIn}
                  onChange={(e) => setEditClockIn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">
                  Clock Out Timestamp
                </label>
                <input
                  type="datetime-local"
                  value={editClockOut}
                  onChange={(e) => setEditClockOut(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">
                  Supervisor Audit Explanation Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Reason for manual timecard adjustment..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setEditingLog(null)}
                className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-white dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-100"
              >
                Save Adjustment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flag Variance Modal */}
      {flaggingLogId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Flag Timecard for Review</span>
              </h3>
              <button onClick={() => setFlaggingLogId(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block text-slate-600 dark:text-slate-400">
                Specify Reason for Discrepancy
              </label>
              <textarea
                rows={3}
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                placeholder="e.g. Excessive break length, unapproved early punch out, missing supervisor authorization..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setFlaggingLogId(null)}
                className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveFlag}
                disabled={!flagReason.trim()}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
              >
                Confirm Flag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
