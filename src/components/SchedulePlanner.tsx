import React, { useState } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { Shift, ShiftType } from '../types';
import {
  Calendar as CalendarIcon,
  Plus,
  Clock,
  Filter,
  Search,
  AlertCircle,
  Repeat,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Check,
} from 'lucide-react';

interface SchedulePlannerProps {
  onOpenCreateShift: () => void;
}

export const SchedulePlanner: React.FC<SchedulePlannerProps> = ({ onOpenCreateShift }) => {
  const {
    shifts,
    departments,
    employees,
    deleteShift,
    approveShiftSwap,
    selectedDepartmentId,
    setSelectedDepartmentId,
  } = useTimekeeping();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShiftType, setSelectedShiftType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'week' | 'day' | 'list'>('week');
  const [dayOffset, setDayOffset] = useState<number>(0);

  // Selected date anchor
  const currentBaseDate = new Date();
  currentBaseDate.setDate(currentBaseDate.getDate() + dayOffset);

  // Generate 7 days for week view
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentBaseDate);
    // align to start of week (Sunday or Monday)
    const dayOfWeek = d.getDay();
    d.setDate(d.getDate() - dayOfWeek + i);
    return d;
  });

  // Filter shifts
  const filteredShifts = shifts.filter((s) => {
    if (selectedDepartmentId !== 'all' && s.departmentId !== selectedDepartmentId) {
      return false;
    }
    if (selectedShiftType !== 'all' && s.shiftType !== selectedShiftType) {
      return false;
    }
    if (searchQuery.trim()) {
      const emp = employees.find((e) => e.id === s.employeeId);
      const query = searchQuery.toLowerCase();
      const matchEmp = emp?.name.toLowerCase().includes(query) || emp?.role.toLowerCase().includes(query);
      const matchNotes = s.notes?.toLowerCase().includes(query);
      if (!matchEmp && !matchNotes) return false;
    }
    return true;
  });

  const shiftTypes: ShiftType[] = [
    'Morning',
    'Afternoon',
    'Graveyard',
    'Split',
    'On-Call',
    'Weekend Surge',
  ];

  const getShiftBadgeColor = (type: ShiftType) => {
    switch (type) {
      case 'Graveyard':
        return 'text-purple-700 bg-purple-50 dark:text-purple-300 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800';
      case 'Split':
        return 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800';
      case 'On-Call':
        return 'text-indigo-700 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800';
      case 'Weekend Surge':
        return 'text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800';
      case 'Afternoon':
        return 'text-cyan-700 bg-cyan-50 dark:text-cyan-300 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800';
      default:
        return 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Left: Department & Shift Type Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Department Select */}
          <select
            value={selectedDepartmentId}
            onChange={(e) => setSelectedDepartmentId(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>

          {/* Shift Type Filter */}
          <select
            value={selectedShiftType}
            onChange={(e) => setSelectedShiftType(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden"
          >
            <option value="all">All Shift Types</option>
            {shiftTypes.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search staff or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-hidden w-44 md:w-56"
            />
          </div>
        </div>

        {/* Right: View Toggles & New Shift Button */}
        <div className="flex items-center gap-2">
          {/* Navigation Offset buttons */}
          <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setDayOffset((prev) => prev - 7)}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-400"
              title="Previous Week"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDayOffset(0)}
              className="px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded font-medium text-slate-700 dark:text-slate-300"
            >
              Today
            </button>
            <button
              onClick={() => setDayOffset((prev) => prev + 7)}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-400"
              title="Next Week"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* View mode segmented buttons */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
            <button
              onClick={() => setViewMode('week')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'week'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Week Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Detailed Roster
            </button>
          </div>

          {/* Create Shift CTA */}
          <button
            onClick={onOpenCreateShift}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shift</span>
          </button>
        </div>
      </div>

      {/* Week Grid View */}
      {viewMode === 'week' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {/* Header row of 7 days */}
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 min-w-[840px]">
            {weekDays.map((day, idx) => {
              const isToday = day.toDateString() === new Date().toDateString();
              return (
                <div
                  key={idx}
                  className={`p-3 text-center border-r border-slate-100 dark:border-slate-800/80 last:border-r-0 ${
                    isToday ? 'bg-slate-50/80 dark:bg-slate-800/40' : ''
                  }`}
                >
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    {day.toLocaleDateString([], { weekday: 'short' })}
                  </div>
                  <div
                    className={`text-base font-semibold font-mono tabular-nums mt-0.5 inline-block px-1.5 py-0.5 rounded ${
                      isToday
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {day.getDate()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grid Body */}
          <div className="grid grid-cols-7 min-w-[840px] divide-x divide-slate-100 dark:divide-slate-800 min-h-[480px]">
            {weekDays.map((day, colIdx) => {
              const dayDateStr = day.toDateString();
              const dayShifts = filteredShifts.filter(
                (s) => new Date(s.startTime).toDateString() === dayDateStr
              );

              return (
                <div key={colIdx} className="p-2 space-y-2">
                  {dayShifts.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-[11px] text-slate-400 py-6">
                      No shifts
                    </div>
                  ) : (
                    dayShifts.map((shift) => {
                      const emp = employees.find((e) => e.id === shift.employeeId);
                      const dept = departments.find((d) => d.id === shift.departmentId);
                      const startTime = new Date(shift.startTime);
                      const endTime = new Date(shift.endTime);

                      return (
                        <div
                          key={shift.id}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 hover:shadow-xs transition-all space-y-1 text-xs group"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${getShiftBadgeColor(
                                shift.shiftType
                              )}`}
                            >
                              {shift.shiftType}
                            </span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => deleteShift(shift.id)}
                                className="text-slate-400 hover:text-rose-600 p-0.5"
                                title="Delete Shift"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="font-semibold text-slate-900 dark:text-white truncate">
                            {emp?.name || 'Unassigned'}
                          </div>

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {dept?.code} · {dept?.name}
                          </div>

                          {shift.status === 'Swap-Requested' && (
                            <div className="pt-1 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-amber-600 dark:text-amber-400">
                              <span>Swap Requested</span>
                              <button
                                onClick={() => approveShiftSwap(shift.id)}
                                className="underline font-semibold"
                              >
                                Approve
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed Roster List View */}
      {viewMode === 'list' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Scheduled Shift Directory ({filteredShifts.length} records)
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              Filtered by: {selectedDepartmentId === 'all' ? 'All Departments' : departments.find(d => d.id === selectedDepartmentId)?.name}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-medium">Employee</th>
                  <th className="py-3 px-4 font-medium">Department</th>
                  <th className="py-3 px-4 font-medium">Shift Type</th>
                  <th className="py-3 px-4 font-medium">Start & End Times</th>
                  <th className="py-3 px-4 font-medium">Break</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Notes</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredShifts.map((shift) => {
                  const emp = employees.find((e) => e.id === shift.employeeId);
                  const dept = departments.find((d) => d.id === shift.departmentId);
                  const start = new Date(shift.startTime);
                  const end = new Date(shift.endTime);

                  return (
                    <tr key={shift.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {emp?.name || 'Unassigned'}
                        </div>
                        <div className="text-[11px] text-slate-400">{emp?.role}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {dept?.code}
                        </span>
                        <div className="text-[11px] text-slate-400">{dept?.name}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getShiftBadgeColor(shift.shiftType)}`}>
                          {shift.shiftType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div>{start.toLocaleDateString()}</div>
                        <div className="text-slate-500 text-[11px]">
                          {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {shift.breakDurationMinutes}m
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                          {shift.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-[200px] truncate">
                        {shift.notes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {shift.status === 'Swap-Requested' && (
                            <button
                              onClick={() => approveShiftSwap(shift.id)}
                              className="px-2 py-1 bg-emerald-600 text-white rounded font-medium text-[11px]"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => deleteShift(shift.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Delete shift"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
