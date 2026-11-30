import React from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import {
  Users,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Coffee,
  Calendar,
  Send,
  DollarSign,
  Repeat,
} from 'lucide-react';

interface DashboardOverviewProps {
  onOpenNewShiftModal: () => void;
  onOpenKioskModal: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  onOpenNewShiftModal,
  onOpenKioskModal,
}) => {
  const {
    departments,
    employees,
    shifts,
    timeLogs,
    liveStats,
    batchApprovePendingLogs,
    triggerAutomatedReminders,
    setActiveTab,
    approveShiftSwap,
    selectedDepartmentId,
    setSelectedDepartmentId,
  } = useTimekeeping();

  const [batchLoading, setBatchLoading] = React.useState(false);
  const [reminderLoading, setReminderLoading] = React.useState(false);
  const [actionNotice, setActionNotice] = React.useState<string | null>(null);

  const handleBatchApprove = async () => {
    setBatchLoading(true);
    const count = await batchApprovePendingLogs();
    setBatchLoading(false);
    setActionNotice(`Approved ${count} pending timecard${count === 1 ? '' : 's'}.`);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleTriggerReminders = async () => {
    setReminderLoading(true);
    const res = await triggerAutomatedReminders();
    setReminderLoading(false);
    setActionNotice(`Evaluated shifts: Dispatched ${res.dispatched} automated shift reminders.`);
    setTimeout(() => setActionNotice(null), 4500);
  };

  // Filtered department if selected
  const displayDepartments = selectedDepartmentId === 'all'
    ? departments
    : departments.filter(d => d.id === selectedDepartmentId);

  // Shifts needing swap approval
  const swapRequests = shifts.filter(s => s.status === 'Swap-Requested');

  // Currently active ongoing logs
  const activeLogs = timeLogs.filter(l => l.status === 'Ongoing');

  return (
    <div className="space-y-8">
      {/* Top Banner Notice if any action taken */}
      {actionNotice && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-800 dark:text-emerald-200 text-sm flex items-center justify-between transition-all">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-xs text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Stat Cards (Single-Elevation, Zero-Pill, Tabular Figures) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* On-Duty Headcount */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <span>On Duty Right Now</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              {liveStats.currentlyOnDuty}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              staff active
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Coffee className="w-3.5 h-3.5 text-amber-500" />
            <span>{liveStats.currentlyOnBreak} currently on break</span>
          </div>
        </div>

        {/* Scheduled Today */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <span>Scheduled Today</span>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              {liveStats.todayScheduledShifts}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              shifts planned
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Across {departments.length} departments
          </div>
        </div>

        {/* Late / Variance Warnings */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <span>Punch Adherence</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              {liveStats.todayLatePunches}
            </span>
            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              tardy entries
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {liveStats.todayLatePunches === 0 ? 'Punctual attendance' : 'Variances flagged for review'}
          </div>
        </div>

        {/* Unapproved Timecards */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <span>Pending Approvals</span>
            <CheckCircle2 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              {liveStats.unapprovedTimeCards}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              cards ready
            </span>
          </div>
          <div className="mt-2">
            {liveStats.unapprovedTimeCards > 0 ? (
              <button
                onClick={handleBatchApprove}
                disabled={batchLoading}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium inline-flex items-center gap-1"
              >
                <span>{batchLoading ? 'Approving...' : '1-Click Approve All'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <span className="text-xs text-emerald-600 dark:text-emerald-400">All logs audited</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Department Staffing Coverage + Live Time Punch Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Department Staffing Distribution */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Department Staffing Coverage
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Real-time ratio of active staff on duty against target staffing minimums
                </p>
              </div>

              {/* Department Filter Selector */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                <button
                  onClick={() => setSelectedDepartmentId('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    selectedDepartmentId === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  All Depts
                </button>
                {departments.map((dept) => (
                  <button
                    key={dept.id}
                    onClick={() => setSelectedDepartmentId(dept.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      selectedDepartmentId === dept.id
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {dept.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              {displayDepartments.map((dept) => {
                // Calculate actual employees clocked in for this department
                const onDutyInDept = activeLogs.filter((l) => l.departmentId === dept.id).length;
                const coveragePercent = Math.min(100, Math.round((onDutyInDept / dept.targetStaffing) * 100));
                const isUnderstaffed = onDutyInDept < dept.targetStaffing;

                return (
                  <div key={dept.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: dept.color }}
                        />
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {dept.name}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 font-mono">{dept.code}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        <span>
                          <strong className="text-slate-900 dark:text-white font-semibold">{onDutyInDept}</strong> / {dept.targetStaffing} target
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className={isUnderstaffed ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {coveragePercent}%
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${coveragePercent}%`,
                          backgroundColor: dept.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Action Bar inside Section */}
            <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Automated shift alerts actively monitor clock variances.
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleTriggerReminders}
                  disabled={reminderLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-slate-500" />
                  <span>{reminderLoading ? 'Scanning...' : 'Trigger Shift Reminders'}</span>
                </button>
                <button
                  onClick={() => setActiveTab('schedule')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 font-medium transition-colors"
                >
                  <span>Open Full Schedule</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Pending Shift Swaps Board if any */}
          {swapRequests.length > 0 && (
            <div className="p-5 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 text-sm font-semibold">
                  <Repeat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Pending Shift Swap Requests ({swapRequests.length})</span>
                </div>
                <span className="text-xs text-amber-700 dark:text-amber-400">Requires supervisor sign-off</span>
              </div>

              <div className="space-y-2">
                {swapRequests.map((s) => {
                  const origEmp = employees.find((e) => e.id === s.employeeId);
                  const targetEmp = employees.find((e) => e.id === s.swapRequestedWithEmployeeId);
                  const dept = departments.find((d) => d.id === s.departmentId);

                  return (
                    <div
                      key={s.id}
                      className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-200/80 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {origEmp?.name || 'Employee'} requesting swap with {targetEmp?.name || 'Unassigned'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {dept?.name} · {s.shiftType} shift · {new Date(s.startTime).toLocaleDateString()} ({new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => approveShiftSwap(s.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-medium transition-colors"
                        >
                          Approve Swap
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Live Active Punches & Kiosk Launcher */}
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Live Attendance Feed
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeLogs.length} active time records
                </p>
              </div>
              <button
                onClick={onOpenKioskModal}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Launch Kiosk
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
              {activeLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No employees currently clocked in.
                </div>
              ) : (
                activeLogs.map((log) => {
                  const emp = employees.find((e) => e.id === log.employeeId);
                  const dept = departments.find((d) => d.id === log.departmentId);
                  const clockInDate = new Date(log.clockIn);
                  const isOnBreak = log.breaks.length > 0 && !log.breaks[log.breaks.length - 1].end;

                  return (
                    <div key={log.id} className="py-3 flex items-start gap-3">
                      {/* Avatar */}
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                        {emp?.avatarUrl ? (
                          <img
                            src={emp.avatarUrl}
                            alt={emp.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {(emp?.name || 'E')[0]}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {emp?.name || 'Unknown'}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {clockInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {dept?.code} · {emp?.role}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px]">
                          {isOnBreak ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              On Break
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              On Duty ({log.locationTag || 'Gate'})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setActiveTab('timelogs')}
                className="w-full py-2 text-center text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                View All Time Records &rarr;
              </button>
            </div>
          </div>

          {/* Quick Payroll Teaser Widget */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Weekly Labor Accrual
              </span>
              <DollarSign className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
              ${liveStats.estimatedWeeklyLaborCost.toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Includes {liveStats.totalWeeklyOvertimeHours}h overtime accrual across departments.
            </p>
            <div className="mt-3">
              <button
                onClick={() => setActiveTab('payroll')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium inline-flex items-center gap-1"
              >
                <span>Generate ADP / Gusto Batch</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
