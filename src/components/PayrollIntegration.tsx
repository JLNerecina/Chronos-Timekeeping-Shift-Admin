import React, { useState } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { PayrollExportFormat, PayrollRun } from '../types';
import {
  DollarSign,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Building,
  Layers,
  ArrowRight,
  ShieldCheck,
  Code2,
} from 'lucide-react';

export const PayrollIntegration: React.FC = () => {
  const {
    payrollRuns,
    timeLogs,
    employees,
    departments,
    generatePayrollBatch,
    syncPayrollBatch,
  } = useTimekeeping();

  const [selectedFormat, setSelectedFormat] = useState<PayrollExportFormat>('ADP-Workforce-Now');
  const [periodStart, setPeriodStart] = useState<string>('2026-11-23');
  const [periodEnd, setPeriodEnd] = useState<string>('2026-11-29');
  const [isGenerating, setIsGenerating] = useState(false);
  const [syncingRunId, setSyncingRunId] = useState<string | null>(null);
  const [syncResponseModal, setSyncResponseModal] = useState<string | null>(null);

  // Pre-payroll audit calculations
  const pendingLogs = timeLogs.filter((l) => l.status === 'Submitted' || l.status === 'Flagged');
  const ongoingLogs = timeLogs.filter((l) => l.status === 'Ongoing');
  const hasComplianceIssues = pendingLogs.length > 0 || ongoingLogs.length > 0;

  const handleGenerateRun = async () => {
    setIsGenerating(true);
    await generatePayrollBatch(periodStart, periodEnd, selectedFormat);
    setIsGenerating(false);
  };

  const handleSyncToApi = async (runId: string) => {
    setSyncingRunId(runId);
    try {
      const res = await syncPayrollBatch(runId);
      setSyncResponseModal(res.responsePayload);
    } catch (err) {
      console.error(err);
    } finally {
      setSyncingRunId(null);
    }
  };

  // Generate downloadable CSV formatted for the specific target payroll software
  const handleDownloadCSV = (run: PayrollRun) => {
    let csvContent = '';
    const dateFormatted = new Date().toISOString().split('T')[0];

    if (run.exportFormat === 'ADP-Workforce-Now') {
      // ADP Standard Timecard Batch Format
      csvContent = 'Co Code,Batch ID,File #,Employee Name,Dept Code,Pay Code,Hours,Rate,Gross Pay\n';
      employees.forEach((emp, idx) => {
        const empLogs = timeLogs.filter((l) => l.employeeId === emp.id);
        const regHours = Number((empLogs.reduce((acc, l) => acc + l.regularMinutes, 0) / 60).toFixed(2));
        const otHours = Number((empLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0) / 60).toFixed(2));
        const dept = departments.find((d) => d.id === emp.departmentId);

        if (regHours > 0) {
          csvContent += `ADP01,${run.id},100${idx + 1},"${emp.name}",${dept?.code || 'GEN'},REG,${regHours},${emp.hourlyRate},${(regHours * emp.hourlyRate).toFixed(2)}\n`;
        }
        if (otHours > 0) {
          csvContent += `ADP01,${run.id},100${idx + 1},"${emp.name}",${dept?.code || 'GEN'},OT,${otHours},${(emp.hourlyRate * 1.5).toFixed(2)},${(otHours * emp.hourlyRate * 1.5).toFixed(2)}\n`;
        }
      });
    } else if (run.exportFormat === 'Gusto') {
      // Gusto Standard Employee Hours Format
      csvContent = 'Employee ID,Full Name,Email,Department,Regular Hours,Overtime Hours,Double OT Hours,Hourly Rate\n';
      employees.forEach((emp, idx) => {
        const empLogs = timeLogs.filter((l) => l.employeeId === emp.id);
        const regHours = Number((empLogs.reduce((acc, l) => acc + l.regularMinutes, 0) / 60).toFixed(2));
        const otHours = Number((empLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0) / 60).toFixed(2));
        const dept = departments.find((d) => d.id === emp.departmentId);

        csvContent += `GUSTO-${emp.id},"${emp.name}",${emp.email},${dept?.name || 'Operations'},${regHours},${otHours},0.0,${emp.hourlyRate}\n`;
      });
    } else if (run.exportFormat === 'QuickBooks-Payroll') {
      // QuickBooks Online / Desktop Time Activity format
      csvContent = 'Date,Employee,Payroll Item,Department Class,Hours,Billable,Description\n';
      timeLogs.forEach((l) => {
        const emp = employees.find((e) => e.id === l.employeeId);
        const dept = departments.find((d) => d.id === l.departmentId);
        const regH = (l.regularMinutes / 60).toFixed(2);
        csvContent += `${new Date(l.clockIn).toISOString().split('T')[0]},"${emp?.name}",Regular Pay,${dept?.code || 'Dept'},${regH},No,"Audited Chronos timecard punch"\n`;
        if (l.overtimeMinutes > 0) {
          csvContent += `${new Date(l.clockIn).toISOString().split('T')[0]},"${emp?.name}",Overtime Pay,${dept?.code || 'Dept'},${(l.overtimeMinutes / 60).toFixed(2)},No,"Overtime authorization"\n`;
        }
      });
    } else {
      // Universal CSV format
      csvContent = 'Run ID,Employee Name,Employee Email,Department,Regular Hours,Overtime Hours,Total Hours,Hourly Rate,Gross Pay\n';
      employees.forEach((emp) => {
        const empLogs = timeLogs.filter((l) => l.employeeId === emp.id);
        const regHours = Number((empLogs.reduce((acc, l) => acc + l.regularMinutes, 0) / 60).toFixed(2));
        const otHours = Number((empLogs.reduce((acc, l) => acc + l.overtimeMinutes, 0) / 60).toFixed(2));
        const totHours = Number((regHours + otHours).toFixed(2));
        const gross = Number((regHours * emp.hourlyRate + otHours * emp.hourlyRate * 1.5).toFixed(2));
        const dept = departments.find((d) => d.id === emp.departmentId);

        csvContent += `${run.id},"${emp.name}",${emp.email},${dept?.name},${regHours},${otHours},${totHours},${emp.hourlyRate},${gross}\n`;
      });
    }

    // Trigger browser download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `chronos_${run.exportFormat.toLowerCase()}_${run.periodStart}_to_${run.periodEnd}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Top Banner: Integration Ecosystem */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Payroll Engine Integration & Export Center
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Seamlessly bridge timekeeping logs, overtime allocations, and department billing codes into major external payroll providers: ADP Workforce Now, Gusto, QuickBooks, and Paychex.
          </p>
        </div>

        {/* Integration Badges (Zero-Pill styling) */}
        <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
          <span>ADP</span>
          <span className="text-slate-300">/</span>
          <span>Gusto</span>
          <span className="text-slate-300">/</span>
          <span>QuickBooks</span>
          <span className="text-slate-300">/</span>
          <span>Paychex</span>
        </div>
      </div>

      {/* Pre-Payroll Audit & Verification Checklist */}
      <div className={`p-5 rounded-xl border transition-colors ${
        hasComplianceIssues
          ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/60'
          : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {hasComplianceIssues ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {hasComplianceIssues ? 'Pre-Payroll Audit Discrepancies Detected' : 'Pre-Payroll Audit Passed Cleanly'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {hasComplianceIssues
                  ? `${pendingLogs.length} unapproved timecards and ${ongoingLogs.length} active open punches require supervisor sign-off before export.`
                  : 'All recorded hours are verified, mathematically audited, and ready for automated payroll disbursement.'}
              </p>
            </div>
          </div>

          <div className="text-xs flex items-center gap-3 font-mono">
            <span className={pendingLogs.length > 0 ? 'text-amber-700 dark:text-amber-300 font-semibold' : 'text-slate-500'}>
              {pendingLogs.length} Unapproved
            </span>
            <span className="text-slate-300">·</span>
            <span className={ongoingLogs.length > 0 ? 'text-cyan-700 dark:text-cyan-300 font-semibold' : 'text-slate-500'}>
              {ongoingLogs.length} Open Clocks
            </span>
          </div>
        </div>
      </div>

      {/* Batch Generator Panel */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Generate New Payroll Batch
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Pay Period Start Date
            </label>
            <input
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Pay Period End Date
            </label>
            <input
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
              Payroll Platform Preset
            </label>
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value as PayrollExportFormat)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="ADP-Workforce-Now">ADP Workforce Now (Standard CSV)</option>
              <option value="Gusto">Gusto Payroll (Hours & Rates CSV)</option>
              <option value="QuickBooks-Payroll">QuickBooks Payroll (Class / Activity CSV)</option>
              <option value="Paychex-Flex">Paychex Flex (Multi-Dept Format)</option>
              <option value="Universal-CSV">Universal Multi-Department CSV</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Calculates individual regular rates and 1.5x overtime wage multipliers per department.
          </span>
          <button
            onClick={handleGenerateRun}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isGenerating ? 'Compiling Batch...' : 'Generate & Audit Payroll Run'}</span>
          </button>
        </div>
      </div>

      {/* History of Payroll Runs */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Compiled Payroll Batches & Sync Archives ({payrollRuns.length})
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            Direct export ready
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Batch ID & Period</th>
                <th className="py-3 px-4 font-medium">Format</th>
                <th className="py-3 px-4 font-medium">Staff Count</th>
                <th className="py-3 px-4 font-medium">Regular Hours</th>
                <th className="py-3 px-4 font-medium">Overtime Hours</th>
                <th className="py-3 px-4 font-medium">Gross Payroll</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Integrations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {payrollRuns.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-mono">
                    <div className="font-semibold text-slate-900 dark:text-white">{run.id}</div>
                    <div className="text-[11px] text-slate-400">
                      {run.periodStart} &rarr; {run.periodEnd}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-900 dark:text-white">
                      {run.exportFormat}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-mono tabular-nums">
                    {run.totalEmployees} employees
                  </td>

                  <td className="py-3 px-4 font-mono tabular-nums">
                    {run.totalRegularHours} hrs
                  </td>

                  <td className="py-3 px-4 font-mono tabular-nums">
                    {run.totalOvertimeHours > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        +{run.totalOvertimeHours} hrs
                      </span>
                    ) : (
                      '0.0'
                    )}
                  </td>

                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    ${run.totalGrossPay.toLocaleString()}
                  </td>

                  <td className="py-3 px-4">
                    {run.status === 'Synced' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Synced to API</span>
                      </span>
                    ) : (
                      <span className="text-blue-600 dark:text-blue-400 font-medium text-[11px]">
                        {run.status}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDownloadCSV(run)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors font-medium text-[11px]"
                        title="Download CSV for Payroll Import"
                      >
                        <Download className="w-3 h-3 text-slate-500" />
                        <span>CSV</span>
                      </button>

                      <button
                        onClick={() => handleSyncToApi(run.id)}
                        disabled={syncingRunId === run.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 transition-colors font-medium text-[11px]"
                        title="Direct Webhook API Sync"
                      >
                        <RefreshCw className={`w-3 h-3 ${syncingRunId === run.id ? 'animate-spin' : ''}`} />
                        <span>Sync API</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Sync Response Modal */}
      {syncResponseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Payroll Software API Acknowledgement
                </h3>
              </div>
              <button
                onClick={() => setSyncResponseModal(null)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                Close
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Simulated webhook payload received from external payroll engine:
            </p>

            <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-xs rounded-lg overflow-x-auto max-h-60 border border-slate-800">
              {syncResponseModal}
            </pre>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSyncResponseModal(null)}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-white dark:text-slate-900 rounded-lg hover:bg-slate-800"
              >
                Acknowledge & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
