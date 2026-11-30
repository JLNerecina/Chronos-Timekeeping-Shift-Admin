import React from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import {
  TrendingUp,
  DollarSign,
  Clock,
  AlertOctagon,
  Users,
  PieChart,
  BarChart,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';

export const RealTimeAnalytics: React.FC = () => {
  const {
    departments,
    employees,
    timeLogs,
    shifts,
    liveStats,
  } = useTimekeeping();

  // 1. Department Labor Expenditure & Budget Consumption
  const departmentCosts = departments.map((dept) => {
    const deptLogs = timeLogs.filter((l) => l.departmentId === dept.id);
    let regularCost = 0;
    let overtimeCost = 0;
    let totalMinutes = 0;

    deptLogs.forEach((l) => {
      const emp = employees.find((e) => e.id === l.employeeId);
      const rate = emp?.hourlyRate || 30.0;
      regularCost += (l.regularMinutes / 60) * rate;
      overtimeCost += (l.overtimeMinutes / 60) * (rate * 1.5);
      totalMinutes += l.totalMinutes;
    });

    const totalCost = regularCost + overtimeCost;
    const totalHours = Number((totalMinutes / 60).toFixed(1));
    const budgetCap = dept.hourlyBudget * 40; // weekly budget equivalent
    const budgetUsedPercent = Math.min(100, Math.round((totalCost / budgetCap) * 100));

    return {
      department: dept,
      regularCost: Math.round(regularCost),
      overtimeCost: Math.round(overtimeCost),
      totalCost: Math.round(totalCost),
      totalHours,
      budgetCap,
      budgetUsedPercent,
    };
  });

  // 2. Overtime Risk Monitor: Employees near 40h weekly threshold
  const employeeHours = employees.map((emp) => {
    const empLogs = timeLogs.filter((l) => l.employeeId === emp.id);
    const totalMins = empLogs.reduce((acc, l) => acc + l.totalMinutes, 0);
    const otMins = empLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0);
    const totalHours = Number((totalMins / 60).toFixed(1));
    const otHours = Number((otMins / 60).toFixed(1));
    const isAtRisk = totalHours >= 36 && totalHours < 40;
    const isOvertime = totalHours >= 40;

    return {
      employee: emp,
      totalHours,
      otHours,
      isAtRisk,
      isOvertime,
      weeklyGross: Math.round((totalHours * emp.hourlyRate) + (otHours * emp.hourlyRate * 0.5)),
    };
  }).sort((a, b) => b.totalHours - a.totalHours);

  // 3. 24-Hour Staffing Density (Hourly Distribution)
  const hourlyStaffing = Array.from({ length: 24 }, (_, hour) => {
    // Check how many shifts cover this hour
    const count = shifts.filter((s) => {
      if (s.status === 'Cancelled') return false;
      const startH = new Date(s.startTime).getHours();
      const endH = new Date(s.endTime).getHours();
      if (startH <= endH) {
        return hour >= startH && hour < endH;
      } else {
        // Graveyard shift spanning midnight
        return hour >= startH || hour < endH;
      }
    }).length;

    return { hour, count };
  });

  const maxStaffing = Math.max(1, ...hourlyStaffing.map((h) => h.count));

  // 4. Attendance Adherence & Punctuality metrics
  const totalAuditedPunches = timeLogs.filter((l) => l.shiftId).length;
  let onTimeCount = 0;
  let lateCount = 0;
  let earlyDepartureCount = 0;

  timeLogs.forEach((l) => {
    if (l.shiftId) {
      const shift = shifts.find((s) => s.id === l.shiftId);
      if (shift) {
        const diffIn = new Date(l.clockIn).getTime() - new Date(shift.startTime).getTime();
        if (diffIn > 10 * 60000) {
          lateCount++;
        } else {
          onTimeCount++;
        }
      }
    }
  });

  const onTimePercent = totalAuditedPunches > 0 ? Math.round((onTimeCount / totalAuditedPunches) * 100) : 96;
  const latePercent = totalAuditedPunches > 0 ? Math.round((lateCount / totalAuditedPunches) * 100) : 4;

  return (
    <div className="space-y-8">
      {/* Top Level Real-Time Financial & Adherence KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Weekly Accrued Payroll</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            ${liveStats.estimatedWeeklyLaborCost.toLocaleString()}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Base regular labor with 1.5x overtime multiplier applied across {departments.length} departments.
          </p>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Shift Adherence Rate</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
            {onTimePercent}%
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium font-mono">{onTimePercent}% On-time</span>
            <span>·</span>
            <span className="text-amber-600 dark:text-amber-400 font-medium font-mono">{latePercent}% Tardy</span>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Overtime Exposure</span>
            <AlertOctagon className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-semibold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {liveStats.totalWeeklyOvertimeHours} hrs
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {employeeHours.filter((e) => e.isAtRisk).length} employees nearing 40h threshold this cycle.
          </p>
        </div>
      </div>

      {/* 2-Column: Department Budget Consumption + 24-Hour Staffing Density */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Department Labor Distribution */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Department Budget & Labor Cost
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Accumulated wages vs weekly department operating ceiling
            </p>
          </div>

          <div className="space-y-4">
            {departmentCosts.map((d) => (
              <div key={d.department.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.department.color }}
                    />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {d.department.name}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-slate-500">{d.totalHours} hrs</span>
                  </div>
                  <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">${d.totalCost.toLocaleString()}</strong> / ${d.budgetCap.toLocaleString()} ({d.budgetUsedPercent}%)
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${d.budgetUsedPercent}%`,
                      backgroundColor: d.department.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 24-Hour Staffing Density Chart */}
        <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                24-Hour Staffing Density
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Staff coverage distribution across all departments by hour of day
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Peak: {maxStaffing} concurrent staff
            </span>
          </div>

          {/* Histogram Bars */}
          <div className="h-44 flex items-end gap-1.5 pt-6 pb-2 border-b border-slate-100 dark:border-slate-800">
            {hourlyStaffing.map((item) => {
              const heightPercent = Math.round((item.count / maxStaffing) * 100);
              const isPeak = item.count === maxStaffing && maxStaffing > 0;

              return (
                <div
                  key={item.hour}
                  className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                >
                  {/* Tooltip on hover */}
                  <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 font-mono">
                    {item.hour}:00 · {item.count} staff
                  </div>
                  <div
                    className={`w-full rounded-t transition-all ${
                      isPeak
                        ? 'bg-blue-600 dark:bg-blue-500'
                        : item.count > 0
                        ? 'bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                        : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                    style={{ height: `${Math.max(8, heightPercent)}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Hour Labels */}
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>00:00 (Night)</span>
            <span>06:00 (Morning)</span>
            <span>12:00 (Noon)</span>
            <span>18:00 (Evening)</span>
            <span>23:00</span>
          </div>
        </div>
      </div>

      {/* Overtime Risk Radar & Threshold Warning Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Overtime Threshold & Weekly Hours Radar
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Statutory 40h/week limit guard
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Employee</th>
                <th className="py-3 px-4 font-medium">Department</th>
                <th className="py-3 px-4 font-medium">Base Rate</th>
                <th className="py-3 px-4 font-medium">Accumulated Hours</th>
                <th className="py-3 px-4 font-medium">Overtime Hours</th>
                <th className="py-3 px-4 font-medium">Threshold Status</th>
                <th className="py-3 px-4 font-medium text-right">Est. Gross Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {employeeHours.map((item) => {
                const dept = departments.find((d) => d.id === item.employee.departmentId);

                return (
                  <tr key={item.employee.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.employee.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{item.employee.role}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {dept?.code}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      ${item.employee.hourlyRate.toFixed(2)}/hr
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {item.totalHours} hrs
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      {item.otHours > 0 ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          +{item.otHours} hrs (1.5x)
                        </span>
                      ) : (
                        <span className="text-slate-400">0.0</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {item.isOvertime ? (
                        <span className="text-amber-700 dark:text-amber-300 font-semibold text-[11px]">
                          In Overtime Range
                        </span>
                      ) : item.isAtRisk ? (
                        <span className="text-blue-700 dark:text-blue-300 font-medium text-[11px]">
                          Approaching 40h ({40 - item.totalHours}h left)
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">
                          Within regular threshold
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-white">
                      ${item.weeklyGross.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
