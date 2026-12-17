import React from 'react';
import { useFinance } from '../context/FinanceContext';
import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  PieChart, 
  Receipt, 
  Target, 
  ShieldAlert, 
  Bot, 
  FileText, 
  Settings, 
  Sparkles,
  Zap,
  Landmark
} from 'lucide-react';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const { currentTab, setCurrentTab, anomalies } = useFinance();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Smart Budgets', icon: PieChart },
    { id: 'bills', label: 'Bills & EMIs', icon: Receipt },
    { id: 'debt', label: 'Debt & Credit', icon: Landmark },
    { id: 'goals', label: 'Financial Goals', icon: Target },
    { 
      id: 'anomalies', 
      label: 'Fraud Alerts', 
      icon: ShieldAlert, 
      badge: anomalies.filter(a => a.status !== 'Resolved').length > 0 ? anomalies.filter(a => a.status !== 'Resolved').length : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
    },
    { id: 'assistant', label: 'AI Assistant', icon: Bot, isHighlight: true },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`
        fixed top-0 left-0 bottom-0 z-50 w-64 bg-slate-900/95 backdrop-blur-md border-r border-slate-800/80 
        flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Logo */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-white">Finova</span>
                <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">AI</span>
              </div>
              <p className="text-[10px] font-medium text-slate-400 tracking-wide uppercase">Financial Intelligence</p>
            </div>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setMobileOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group
                  ${isActive 
                    ? item.isHighlight
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/20'
                      : 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? (item.isHighlight ? 'text-white' : 'text-indigo-400') : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
                {item.isHighlight && !isActive && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Pro / Hackathon Banner */}
        <div className="p-4 m-4 rounded-2xl bg-gradient-to-b from-indigo-950/40 to-slate-900 border border-indigo-500/20 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-indigo-500/10 rounded-full blur-xl" />
          <div className="flex items-center gap-2 mb-1 text-indigo-400 font-semibold text-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hackathon Demo MVP</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-3">
            Connected AI financial intelligence engine active.
          </p>
          <button 
            onClick={() => setCurrentTab('assistant')}
            className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-colors"
          >
            Launch AI Assistant
          </button>
        </div>

        {/* Demo User Footer */}
        <div className="p-4 border-t border-slate-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-white text-sm">
            AM
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">Alex Morgan</p>
            <p className="text-[11px] text-emerald-400 font-medium truncate">Pro Demo Account</p>
          </div>
        </div>
      </aside>
    </>
  );
};
