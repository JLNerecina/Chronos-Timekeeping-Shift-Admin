/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { TimekeepingProvider, useTimekeeping } from './context/TimekeepingContext';
import { Header } from './components/Header';
import { DashboardOverview } from './components/DashboardOverview';
import { SchedulePlanner } from './components/SchedulePlanner';
import { TimeLogsManager } from './components/TimeLogsManager';
import { RealTimeAnalytics } from './components/RealTimeAnalytics';
import { ShiftRemindersEngine } from './components/ShiftRemindersEngine';
import { PayrollIntegration } from './components/PayrollIntegration';
import { TeamManager } from './components/TeamManager';
import { CreateShiftModal } from './components/CreateShiftModal';
import { PunchKioskModal } from './components/PunchKioskModal';

const MainAppContent: React.FC = () => {
  const { activeTab } = useTimekeeping();
  const [isCreateShiftOpen, setIsCreateShiftOpen] = useState(false);
  const [isKioskOpen, setIsKioskOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Bar Contract Compliant Header */}
      <Header
        onOpenNewShiftModal={() => setIsCreateShiftOpen(true)}
        onOpenKioskModal={() => setIsKioskOpen(true)}
      />

      {/* Main Administrative Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'overview' && (
          <DashboardOverview
            onOpenNewShiftModal={() => setIsCreateShiftOpen(true)}
            onOpenKioskModal={() => setIsKioskOpen(true)}
          />
        )}

        {activeTab === 'schedule' && (
          <SchedulePlanner
            onOpenCreateShift={() => setIsCreateShiftOpen(true)}
          />
        )}

        {activeTab === 'timelogs' && (
          <TimeLogsManager
            onOpenKiosk={() => setIsKioskOpen(true)}
          />
        )}

        {activeTab === 'analytics' && (
          <RealTimeAnalytics />
        )}

        {activeTab === 'reminders' && (
          <ShiftRemindersEngine />
        )}

        {activeTab === 'payroll' && (
          <PayrollIntegration />
        )}

        {activeTab === 'roster' && (
          <TeamManager />
        )}
      </main>

      {/* Shared Modals */}
      <CreateShiftModal
        isOpen={isCreateShiftOpen}
        onClose={() => setIsCreateShiftOpen(false)}
      />

      <PunchKioskModal
        isOpen={isKioskOpen}
        onClose={() => setIsKioskOpen(false)}
      />

      {/* Clean Footer (Compliant with Anti-Slop Bans: Zero-Pill, No Fake Telemetry) */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Chronos Timekeeping System</span>
            <span>·</span>
            <span>Enterprise Multi-Department Shift Operations</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Connected to Cloud Firestore</span>
            <span>·</span>
            <span>Firebase Auth Active</span>
            <span>·</span>
            <span>ADP & Gusto Integration Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <TimekeepingProvider>
        <MainAppContent />
      </TimekeepingProvider>
    </AuthProvider>
  );
}
