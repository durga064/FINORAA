import React, { useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';

import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { SmartBudgetPage } from './pages/SmartBudgetPage';
import { BillsPage } from './pages/BillsPage';
import { GoalsPage } from './pages/GoalsPage';
import { AnomaliesPage } from './pages/AnomaliesPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent: React.FC = () => {
  const { currentTab, loading, theme } = useFinance();
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const renderTab = () => {
    switch (currentTab) {
      case 'dashboard': return <DashboardPage />;
      case 'transactions': return <TransactionsPage />;
      case 'budgets': return <SmartBudgetPage />;
      case 'bills': return <BillsPage />;
      case 'goals': return <GoalsPage />;
      case 'anomalies': return <AnomaliesPage />;
      case 'assistant': return <AIAssistantPage />;
      case 'reports': return <ReportsPage />;
      case 'settings': return <SettingsPage />;
      default: return <DashboardPage />;
    }
  };

  return (
    <div className={`min-h-screen flex flex-col md:flex-row font-sans ${theme === 'light' ? 'bg-slate-50 text-slate-900 light-theme' : 'bg-slate-950 text-slate-100'}`}>
      {/* Navigation Sidebar */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Workspace Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <Navbar setMobileOpen={setMobileOpen} />

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="flex items-center justify-center min-h-[60vh]">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-semibold text-slate-400">Loading Finova AI Telemetry...</p>
              </div>
            </div>
          ) : (
            renderTab()
          )}
        </main>
      </div>

      {/* Toast Alert Notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <AppContent />
    </FinanceProvider>
  );
}
