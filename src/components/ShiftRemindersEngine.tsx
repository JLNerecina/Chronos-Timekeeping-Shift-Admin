import React, { useState } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { ShiftReminder, DeliveryChannel, ReminderType } from '../types';
import {
  Bell,
  Send,
  CheckCircle2,
  Clock,
  MessageSquare,
  Mail,
  Smartphone,
  Hash,
  Play,
  Trash2,
  Plus,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const ShiftRemindersEngine: React.FC = () => {
  const {
    reminders,
    shifts,
    employees,
    departments,
    triggerAutomatedReminders,
    sendReminderNow,
    dismissReminder,
  } = useTimekeeping();

  const [isTriggering, setIsTriggering] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const handleRunTrigger = async () => {
    setIsTriggering(true);
    const res = await triggerAutomatedReminders();
    setIsTriggering(false);
    setLastScanResult(`Scan complete: Dispatched ${res.dispatched} automated alerts.`);
    setTimeout(() => setLastScanResult(null), 5000);
  };

  const filteredReminders = reminders.filter((r) => {
    if (channelFilter !== 'all' && r.channel !== channelFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    return true;
  });

  const getChannelIcon = (channel: DeliveryChannel) => {
    switch (channel) {
      case 'SMS':
        return <Smartphone className="w-3.5 h-3.5 text-blue-500" />;
      case 'Email':
        return <Mail className="w-3.5 h-3.5 text-emerald-500" />;
      case 'Slack':
        return <Hash className="w-3.5 h-3.5 text-purple-500" />;
      case 'Push':
        return <Bell className="w-3.5 h-3.5 text-amber-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview & Trigger Control Hero */}
      <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Automated Shift Reminders & Attendance Alerts
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Proactively notifies staff across SMS, Email, Push notifications, and Slack webhooks before shifts begin, and warns administrators of tardy punches or overtime limits.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleRunTrigger}
            disabled={isTriggering}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isTriggering ? 'Evaluating Shifts...' : 'Run Automated Scan Now'}</span>
          </button>
        </div>
      </div>

      {lastScanResult && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>{lastScanResult}</span>
        </div>
      )}

      {/* Automated Reminder Rules Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>24-Hour Notice</span>
            <Mail className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Upcoming Shift Digest
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Sent 24h before scheduled shift with station details and department briefing.
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>2-Hour Prior</span>
            <Smartphone className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            SMS Travel Reminder
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Direct SMS to employee mobile phone with shift start timestamp.
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>15-Minute Kiosk Alert</span>
            <Bell className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Mobile Push Notification
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            App prompt reminding staff to check-in at their department punch terminal.
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>+10m Late Escalation</span>
            <Hash className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Slack Supervisor Alert
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Webhook posted to #shift-ops if no clock-in registered within 10m of shift start.
          </p>
        </div>
      </div>

      {/* Reminder Queue & Dispatch Logs Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Dispatch Queue & Notification Log ({filteredReminders.length})
            </h3>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {/* Channel filter */}
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Channels</option>
              <option value="SMS">SMS</option>
              <option value="Email">Email</option>
              <option value="Push">Push</option>
              <option value="Slack">Slack Webhook</option>
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="Scheduled">Queued / Scheduled</option>
              <option value="Sent">Sent & Delivered</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Channel</th>
                <th className="py-3 px-4 font-medium">Trigger Rule</th>
                <th className="py-3 px-4 font-medium">Recipient Staff</th>
                <th className="py-3 px-4 font-medium">Rendered Notification Payload</th>
                <th className="py-3 px-4 font-medium">Scheduled Time</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredReminders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No reminders queued or logged for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredReminders.map((rem) => {
                  const emp = employees.find((e) => e.id === rem.employeeId);
                  const isSent = rem.status === 'Sent';

                  return (
                    <tr key={rem.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-medium text-[11px]">
                          {getChannelIcon(rem.channel)}
                          <span>{rem.channel}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {rem.reminderType}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {emp?.name || 'Staff Member'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {rem.channel === 'SMS' ? emp?.phone || 'Mobile' : emp?.email || 'Corporate Email'}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-[280px]">
                        <p className="line-clamp-2">{rem.message}</p>
                      </td>

                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                        {new Date(rem.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        <div className="text-[10px] text-slate-400">{new Date(rem.scheduledTime).toLocaleDateString()}</div>
                      </td>

                      <td className="py-3 px-4">
                        {isSent ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Delivered</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium text-[11px]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Queued</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isSent && (
                            <button
                              onClick={() => sendReminderNow(rem.id)}
                              className="px-2 py-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded font-medium text-[11px] hover:bg-slate-800"
                              title="Force Immediate Dispatch"
                            >
                              Send Now
                            </button>
                          )}
                          <button
                            onClick={() => dismissReminder(rem.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Dismiss reminder"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
    </div>
  );
};
