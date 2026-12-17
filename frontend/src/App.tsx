import React, { Suspense, lazy, useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage').then(module => ({ default: module.TransactionsPage })));
const SmartBudgetPage = lazy(() => import('./pages/SmartBudgetPage').then(module => ({ default: module.SmartBudgetPage })));
const BillsPage = lazy(() => import('./pages/BillsPage').then(module => ({ default: module.BillsPage })));
const GoalsPage = lazy(() => import('./pages/GoalsPage').then(module => ({ default: module.GoalsPage })));
const AnomaliesPage = lazy(() => import('./pages/AnomaliesPage').then(module => ({ default: module.AnomaliesPage })));
const AIAssistantPage = lazy(() => import('./pages/AIAssistantPage').then(module => ({ default: module.AIAssistantPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(module => ({ default: module.ReportsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(module => ({ default: module.SettingsPage })));
const DebtCreditPage = lazy(() => import('./pages/DebtCreditPage').then(module => ({ default: module.DebtCreditPage })));

const AppContent: React.FC = () => {
  const { currentTab, loading, theme } = useFinance();
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const renderTab = () => {
    switch (currentTab) {
      case 'dashboard': return <DashboardPage />;
      case 'transactions': return <TransactionsPage />;
      case 'budgets': return <SmartBudgetPage />;
      case 'bills': return <BillsPage />;
      case 'debt': return <DebtCreditPage />;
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
            <Suspense fallback={<div className="flex justify-center py-16 text-xs text-slate-400">Loading module...</div>}>
              {renderTab()}
            </Suspense>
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
