import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { 
  PieChart, 
  Plus, 
  Sparkles, 
  AlertTriangle, 
  TrendingUp, 
  CheckCircle2, 
  ShieldCheck, 
  Utensils, 
  Car, 
  ShoppingBag, 
  Home, 
  Film, 
  X 
} from 'lucide-react';
import * as api from '../services/api';

export const SmartBudgetPage: React.FC = () => {
  const { budgets, addBudget, user, addToast, refreshData } = useFinance();
  const [monthlyIncomeInput, setMonthlyIncomeInput] = useState<number>(user?.monthlyIncome || 45000);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Budget Form
  const [category, setCategory] = useState('Entertainment');
  const [planned, setPlanned] = useState('');

  const totalPlanned = budgets.reduce((acc, b) => acc + b.planned, 0);
  const totalSpent = budgets.reduce((acc, b) => acc + b.spent, 0);

  const highestSpentBudget = budgets
    .filter(b => (b.spent / b.planned) >= 0.85) // Only consider if >= 85% spent
    .sort((a, b) => (b.spent / b.planned) - (a.spent / a.planned))[0];


  const getCategoryIcon = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'food & dining':
      case 'food': return <Utensils className="w-4 h-4 text-amber-400" />;
      case 'transport': return <Car className="w-4 h-4 text-emerald-400" />;
      case 'shopping': return <ShoppingBag className="w-4 h-4 text-indigo-400" />;
      case 'rent & utilities':
      case 'rent': return <Home className="w-4 h-4 text-sky-400" />;
      case 'entertainment': return <Film className="w-4 h-4 text-purple-400" />;
      default: return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
    }
  };

  const handleAutoSuggest = async () => {
    try {
      const suggestions = await api.fetchAutoSuggestBudgets(monthlyIncomeInput);
      for (const s of suggestions) {
        if (s.category && s.planned) {
          await addBudget({
            category: s.category,
            planned: s.planned,
            icon: s.icon || 'PieChart',
            color: s.color || 'indigo'
          });
        }
      }
      addToast('success', 'Auto-Budget Created', `Generated 50/30/20 budget for ₹${monthlyIncomeInput.toLocaleString()}`);
      refreshData();
    } catch (err) {
      addToast('error', 'Failed to generate auto budget');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planned) return;
    addBudget({
      category,
      planned: parseFloat(planned),
      icon: 'PieChart',
      color: 'indigo'
    });
    setPlanned('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Smart Budget Planner</h1>
          <p className="text-sm text-slate-400 mt-1">Set monthly limits and optimize cashflow with 50/30/20 financial AI modeling.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleAutoSuggest}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-purple-500/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Auto-Generate 50/30/20</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Budget</span>
          </button>
        </div>
      </div>

      {/* Monthly Income Input Banner */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Monthly Income Baseline</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white font-extrabold text-sm">₹</span>
            <input
              type="number"
              value={monthlyIncomeInput}
              onChange={(e) => setMonthlyIncomeInput(Number(e.target.value))}
              className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-extrabold text-base focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-400">Total Planned Allocation</span>
            <span className="text-white font-bold">₹{totalPlanned.toLocaleString('en-IN')} / ₹{monthlyIncomeInput.toLocaleString('en-IN')}</span>
          </div>
          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all ${totalPlanned > monthlyIncomeInput ? 'bg-rose-500' : 'bg-indigo-500'}`}
              style={{ width: `${Math.min(100, (totalPlanned / monthlyIncomeInput) * 100)}%` }}
            />
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
          <p className="font-bold text-white flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Cashflow Health: Optimal</span>
          </p>
          <p className="text-slate-400 text-[11px]">Unallocated disposable margin: ₹{(monthlyIncomeInput - totalPlanned).toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Warning Recommendation Banner */}
      {highestSpentBudget && (
        <div className="p-5 rounded-3xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-amber-300">Intelligent Budget Warning</h4>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Your {highestSpentBudget.category} spending has reached <strong>{Math.round((highestSpentBudget.spent / highestSpentBudget.planned) * 100)}% (₹{highestSpentBudget.spent.toLocaleString('en-IN')} spent of ₹{highestSpentBudget.planned.toLocaleString('en-IN')})</strong>. Trimming discretionary expenses this month will protect your savings rate.
            </p>
          </div>
        </div>
      )}

      {/* Budget Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((b) => {
          const pct = Math.min(100, Math.round((b.spent / b.planned) * 100));
          const isWarning = pct >= 85;
          const isOver = pct >= 100;
          
          // Calculate daily burn rate assuming 30 days in a month
          const currentDay = new Date().getDate();
          const dailyBurn = currentDay > 0 ? b.spent / currentDay : 0;

          return (
            <div key={b.id} className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-slate-800 border border-slate-700/50">
                    {getCategoryIcon(b.category)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white">{b.category}</h3>
                    <p className="text-xs text-slate-400">Monthly Allocation</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                  isOver ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                  isWarning ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                  'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {pct}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOver ? 'bg-rose-500' : isWarning ? 'bg-amber-400' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-semibold text-slate-400">
                  <span>Spent: ₹{b.spent.toLocaleString('en-IN')}</span>
                  <span>Planned: ₹{b.planned.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex flex-col">
                  <span className="text-slate-400">Remaining Buffer</span>
                  <span className={`font-bold ${b.planned - b.spent < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    ₹{(b.planned - b.spent).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-slate-400">Daily Burn Rate</span>
                  <span className="font-bold text-white">₹{Math.round(dailyBurn).toLocaleString('en-IN')}/day</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="font-bold text-lg text-white">Create Category Budget</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Healthcare, Travel, Subscriptions"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Planned Monthly Limit (₹)</label>
                <input
                  type="number"
                  required
                  min="500"
                  value={planned}
                  onChange={(e) => setPlanned(e.target.value)}
                  placeholder="5000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-bold"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all mt-4"
              >
                Create Budget
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
