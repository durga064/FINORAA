import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { FinancialGoal } from '../types';
import * as api from '../services/api';
import { 
  Target, 
  Plus, 
  Sparkles, 
  AlertTriangle, 
  Laptop, 
  Shield, 
  Palmtree, 
  Car, 
  X,
  Award,
  PlusCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

// Compute months remaining until a deadline date (min 1)
function monthsUntilDeadline(deadline: string): number {
  const now = new Date();
  const due = new Date(deadline);
  const months = (due.getFullYear() - now.getFullYear()) * 12 + (due.getMonth() - now.getMonth());
  return Math.max(1, months);
}

export const GoalsPage: React.FC = () => {
  const { goals, addGoal, setCurrentTab, addToast, refreshData } = useFinance();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [contributeGoal, setContributeGoal] = useState<FinancialGoal | null>(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributionIdempotencyKey, setContributionIdempotencyKey] = useState('');

  // New Goal Form
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState('Tech Gadget');

  const getGoalIcon = (title: string, cat: string) => {
    const lower = (title + ' ' + cat).toLowerCase();
    if (lower.includes('macbook') || lower.includes('laptop') || lower.includes('tech')) return <Laptop className="w-4 h-4 text-indigo-400" />;
    if (lower.includes('emergency') || lower.includes('reserve')) return <Shield className="w-4 h-4 text-emerald-400" />;
    if (lower.includes('trip') || lower.includes('goa') || lower.includes('vacation')) return <Palmtree className="w-4 h-4 text-amber-400" />;
    if (lower.includes('car') || lower.includes('scooter')) return <Car className="w-4 h-4 text-sky-400" />;
    return <Target className="w-4 h-4 text-purple-400" />;
  };

  const handleCelebrate = () => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetAmount || !deadline) return;

    addGoal({
      title,
      targetAmount: parseFloat(targetAmount),
      currentAmount: currentAmount ? parseFloat(currentAmount) : 0,
      deadline,
      category,
      projectedDelayDays: 0,
      delayReason: null
    });

    setTitle('');
    setTargetAmount('');
    setCurrentAmount('');
    setDeadline('');
    setIsModalOpen(false);
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributeGoal || !contributeAmount) return;
    const amt = parseFloat(contributeAmount);
    if (isNaN(amt) || amt <= 0) return;

    try {
      await api.contributeToGoal(contributeGoal.id, amt, contributionIdempotencyKey);
      addToast('success', 'Contribution Added', `₹${amt.toLocaleString('en-IN')} added to "${contributeGoal.title}"`);
      await refreshData();
      // Check if goal now completed
      if (contributeGoal.currentAmount + amt >= contributeGoal.targetAmount) {
        setTimeout(handleCelebrate, 400);
        addToast('success', '🎉 Goal Completed!', `You reached "${contributeGoal.title}"`);
      }
    } catch {
      addToast('error', 'Failed to add contribution');
    }

    setContributeAmount('');
    setContributeGoal(null);
    setContributionIdempotencyKey('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Financial Goals</h1>
          <p className="text-sm text-slate-400 mt-1">Set long-term savings targets with dynamic timeline delay prediction.</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Financial Goal</span>
        </button>
      </div>

      {/* Connected Goal Intelligence Alert */}
      <div className="p-5 rounded-3xl bg-indigo-950/40 border border-indigo-500/30 flex items-start gap-3.5 shadow-xl">
        <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-sm text-indigo-300">Connected AI Impact Telemetry</h4>
          <p className="text-xs text-slate-300 leading-relaxed">
            Finova AI recalculates goal timing from current budget overruns and savings progress.
            {(() => {
              const macbook = goals.find(goal => /macbook|laptop/i.test(goal.title));
              if (!macbook) return ' Create a goal to view its projection.';
              if (macbook.status === 'Completed' || macbook.projectedDelayDays === 0) {
                return ` ${macbook.title} is currently ${String(macbook.status || 'on track').toLowerCase()}.`;
              }
              return ` ${macbook.title} has a projected ${macbook.projectedDelayDays}-day delay.`;
            })()}
          </p>
          <button 
            onClick={() => setCurrentTab('assistant')}
            className="text-xs font-bold text-indigo-400 hover:underline mt-1 inline-block"
          >
            Ask Finova AI how to fix this delay →
          </button>
        </div>
      </div>

      {/* Goals Cards Grid */}
      {goals.length === 0 ? (
        <div className="py-24 rounded-3xl bg-slate-900/90 border border-dashed border-slate-700 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-800 flex items-center justify-center">
            <Target className="w-8 h-8 text-slate-500" />
          </div>
          <div className="text-center">
            <h4 className="font-bold text-base text-white">No Goals Yet</h4>
            <p className="text-xs text-slate-400 mt-1">Create your first financial goal to start tracking progress.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Goal</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const isComplete = pct >= 100;
            const hasDelay = (g.projectedDelayDays || 0) > 0;

            // Real monthly requirement: compute from actual deadline
            const monthsLeft = monthsUntilDeadline(g.deadline);
            const monthlyReq = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;

            return (
              <div key={g.id} className={`p-6 rounded-3xl bg-slate-900/90 border shadow-xl space-y-4 relative overflow-hidden flex flex-col justify-between transition-all hover:border-slate-700 ${hasDelay ? 'border-amber-500/40' : 'border-slate-800/80'} ${isComplete ? 'border-emerald-500/40' : ''}`}>
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-slate-800 border border-slate-700/50">
                        {getGoalIcon(g.title, g.category)}
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-white">{g.title}</h3>
                        <p className="text-xs text-slate-400">{g.category}</p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                      isComplete ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                      hasDelay ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                      'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    }`}>
                      {isComplete ? 'Completed!' : `${pct}%`}
                    </span>
                  </div>

                  {/* Amount Progress */}
                  <div className="space-y-1.5 mb-4">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-400">Progress</span>
                      <span className="text-white font-bold">₹{g.currentAmount.toLocaleString('en-IN')} / ₹{g.targetAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                      <div 
                        className={`h-full rounded-full transition-all duration-700 ${isComplete ? 'bg-emerald-400' : hasDelay ? 'bg-amber-400' : 'bg-indigo-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Delay Warning if present */}
                  {hasDelay && (
                    <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 space-y-1 mb-2">
                      <div className="flex items-center gap-1.5 font-bold text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>+{g.projectedDelayDays} Days Projected Delay</span>
                      </div>
                      <p className="text-[11px] text-amber-200/70 leading-snug">{g.delayReason}</p>
                    </div>
                  )}
                </div>

                {/* Goal Footer Details */}
                <div className="pt-4 border-t border-slate-800/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Required Monthly Saving:</span>
                    <span className="font-bold text-white">
                      {isComplete ? '—' : `₹${monthlyReq.toLocaleString('en-IN')}/mo`}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Target Deadline:</span>
                    <span className="font-semibold text-slate-200">{g.deadline}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Months Remaining:</span>
                    <span className="font-semibold text-slate-200">{isComplete ? 0 : monthsLeft} month{monthsLeft !== 1 ? 's' : ''}</span>
                  </div>

                  {isComplete ? (
                    <button
                      onClick={handleCelebrate}
                      className="w-full mt-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <Award className="w-4 h-4" />
                      <span>Celebrate Goal Completion 🎉</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setContributeGoal(g);
                        setContributionIdempotencyKey(
                          globalThis.crypto?.randomUUID?.() || `goal_${g.id}_${Date.now()}`
                        );
                      }}
                      className="w-full mt-2 py-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Contribute to Goal</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Goal Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="font-bold text-lg text-white">Create Financial Goal</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. MacBook Air, Goa Vacation, Car"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Target Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="60000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Current Saved (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Target Deadline</label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="Tech Gadget">Tech Gadget</option>
                    <option value="Security">Security / Reserve</option>
                    <option value="Travel">Travel / Vacation</option>
                    <option value="Vehicle">Vehicle</option>
                    <option value="Education">Education</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all mt-4"
              >
                Save Goal
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Contribute to Goal Modal */}
      {contributeGoal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="font-bold text-base text-white">Contribute to Goal</h3>
                <p className="text-xs text-slate-400 mt-0.5">{contributeGoal.title}</p>
              </div>
              <button onClick={() => {
                setContributeGoal(null);
                setContributionIdempotencyKey('');
              }} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current progress quick view */}
            <div className="mb-4 p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Current</span>
                <span className="font-bold text-white">₹{contributeGoal.currentAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Remaining</span>
                <span className="font-bold text-amber-400">₹{(contributeGoal.targetAmount - contributeGoal.currentAmount).toLocaleString('en-IN')}</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${Math.round((contributeGoal.currentAmount / contributeGoal.targetAmount) * 100)}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleContribute} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Contribution Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={contributeGoal.targetAmount - contributeGoal.currentAmount}
                  value={contributeAmount}
                  onChange={(e) => setContributeAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-bold"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all"
              >
                Add Contribution
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
