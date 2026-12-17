import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { Sparkles, ChevronRight, Play } from 'lucide-react';

export const HackathonDemoBar: React.FC = () => {
  const { setCurrentTab } = useFinance();
  const [activeStep, setActiveStep] = useState<number>(1);
  const [expanded, setExpanded] = useState<boolean>(true);

  const steps = [
    {
      step: 1,
      title: '1. Dashboard Overview',
      tab: 'dashboard',
      description: 'View 82/100 Financial Health Score & 4 KPI summary cards.',
    },
    {
      step: 2,
      title: '2. Transactions',
      tab: 'transactions',
      description: 'Notice normal spending patterns + suspicious ₹75,000 transaction.',
    },
    {
      step: 3,
      title: '3. Fraud Alerts',
      tab: 'anomalies',
      description: 'Check the statistical risk diagnosis and explainable risk factors.',
    },
    {
      step: 4,
      title: '4. Budgets',
      tab: 'budgets',
      description: 'See the backend-calculated budget utilization and warning state.',
    },
    {
      step: 5,
      title: '5. Financial Goals',
      tab: 'goals',
      description: 'Observe the backend-calculated goal projection from actual budget and savings data.',
    },
    {
      step: 6,
      title: '6. Ask AI Assistant',
      tab: 'assistant',
      description: 'Ask: "Can I still reach my laptop goal in 6 months?"',
    },
    {
      step: 7,
      title: '7. AI Recommendation',
      tab: 'assistant',
      description: 'Ask: "What should I change?" -> AI gives actionable steps.',
    },
  ];

  const handleStepClick = (s: typeof steps[0]) => {
    setActiveStep(s.step);
    setCurrentTab(s.tab);
  };

  return (
    <div className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-900 to-purple-950/80 border border-indigo-500/30 p-4 shadow-xl relative overflow-hidden">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Connected Intelligence Demo Story</span>
          </div>
          <p className="text-xs text-slate-300 font-medium hidden sm:block">
            Step {activeStep} of 7 — Click any step to evaluate connected financial AI logic
          </p>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          {expanded ? 'Collapse Flow' : 'Expand Flow'}
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {steps.map((s) => {
            const isSelected = activeStep === s.step;
            return (
              <button
                key={s.step}
                onClick={() => handleStepClick(s)}
                className={`
                  p-2.5 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between group
                  ${isSelected
                    ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-md shadow-indigo-500/10'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }
                `}
              >
                <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                  <span className={isSelected ? 'text-indigo-300' : 'text-slate-500'}>STEP 0{s.step}</span>
                  {isSelected ? (
                    <Play className="w-3 h-3 text-indigo-400 fill-indigo-400" />
                  ) : (
                    <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </div>
                <p className="text-xs font-semibold leading-tight line-clamp-1">{s.title.split('. ')[1]}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
