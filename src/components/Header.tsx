import React, { useState, useEffect } from 'react';
import { useTimekeeping } from '../context/TimekeepingContext';
import { useAuth } from '../context/AuthContext';
import { ActiveTab } from '../types';
import {
  Clock,
  Calendar,
  FileText,
  BarChart3,
  Bell,
  DollarSign,
  Users,
  Sun,
  Moon,
  LogIn,
  LogOut,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';

interface HeaderProps {
  onOpenNewShiftModal: () => void;
  onOpenKioskModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenNewShiftModal, onOpenKioskModal }) => {
  const { activeTab, setActiveTab, liveStats, reminders } = useTimekeeping();
  const { currentUser, isAdmin, login, logout, userRole, setUserRole } = useAuth();
  const [isDark, setIsDark] = useState(false);

  // Initialize theme based on document class or preference
  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
  };

  const navItems: { tab: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { tab: 'overview', label: 'Overview', icon: <Clock className="w-4 h-4" /> },
    { tab: 'schedule', label: 'Schedule', icon: <Calendar className="w-4 h-4" /> },
    { tab: 'timelogs', label: 'Time Logs', icon: <FileText className="w-4 h-4" />, badge: liveStats.unapprovedTimeCards },
    { tab: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { tab: 'reminders', label: 'Reminders', icon: <Bell className="w-4 h-4" />, badge: reminders.filter(r => r.status === 'Scheduled').length },
    { tab: 'payroll', label: 'Payroll Export', icon: <DollarSign className="w-4 h-4" /> },
    { tab: 'roster', label: 'Team', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        
        {/* Zone 1: Single text element wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-100 flex items-center justify-center text-white dark:text-slate-900 shadow-sm">
            <Clock className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Chronos Admin
          </span>
        </div>

        {/* Zone 2: 4-7 Clean single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {navItems.map((item) => {
            const isActive = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => setActiveTab(item.tab)}
                className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 text-[10px] font-mono tabular-nums font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 rounded">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button + utilities */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Quick Punch Kiosk Button */}
          <button
            onClick={onOpenKioskModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            title="Open Live Attendance Punch Kiosk"
          >
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Punch Kiosk</span>
          </button>

          {/* Primary Action Button */}
          <button
            onClick={onOpenNewShiftModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create Shift</span>
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg transition-colors"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* User Sign In / Profile */}
          {currentUser ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-semibold overflow-hidden">
                {currentUser.photoURL ? (
                  <img src={currentUser.photoURL} alt={currentUser.displayName || 'User'} className="w-full h-full object-cover" />
                ) : (
                  <span>{(currentUser.displayName || currentUser.email || 'A')[0].toUpperCase()}</span>
                )}
              </div>
              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={login}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Google Auth</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation row */}
      <div className="lg:hidden flex items-center justify-start overflow-x-auto px-4 py-2 border-t border-slate-100 dark:border-slate-800 gap-4 text-xs font-medium no-scrollbar">
        {navItems.map((item) => (
          <button
            key={item.tab}
            onClick={() => setActiveTab(item.tab)}
            className={`whitespace-nowrap shrink-0 py-1 px-2 rounded ${
              activeTab === item.tab
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
            {item.badge !== undefined && item.badge > 0 && ` (${item.badge})`}
          </button>
        ))}
      </div>
    </header>
  );
};
