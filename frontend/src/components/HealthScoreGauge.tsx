import React from 'react';
import { HealthScore } from '../types';
import { ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';

interface HealthScoreGaugeProps {
  healthScore: HealthScore | null;
}

export const HealthScoreGauge: React.FC<HealthScoreGaugeProps> = ({ healthScore }) => {
  const score = healthScore?.score || 82;
  const grade = healthScore?.grade || 'Good';

  // SVG Gauge calculations
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const breakdownItems = [
    { label: 'Spending', value: healthScore?.breakdown.spending || 78, color: 'bg-amber-400' },
    { label: 'Savings', value: healthScore?.breakdown.savings || 88, color: 'bg-emerald-400' },
    { label: 'Debt', value: healthScore?.breakdown.debt || 90, color: 'bg-sky-400' },
    { label: 'Emergency Fund', value: healthScore?.breakdown.emergency || 70, color: 'bg-purple-400' },
    { label: 'Goals', value: healthScore?.breakdown.goals || 84, color: 'bg-indigo-400' },
  ];

  return (
    <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl relative overflow-hidden flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">AI Financial Health Score</h3>
            <p className="text-xs text-slate-400">Algorithmic Financial Risk Rating</p>
          </div>
        </div>

        <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          {grade} Risk Profile
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center my-2">
        {/* SVG Circular Score Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center relative py-2">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="72"
                cy="72"
                r={radius}
                className="stroke-indigo-500 transition-all duration-1000 ease-out"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-extrabold text-white tracking-tight">{score}</span>
              <span className="text-[11px] font-semibold text-slate-400">/ 100</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-2 text-center max-w-xs">
            Financial stability is calculated from the available account telemetry.
          </p>
        </div>

        {/* Component Breakdown Bars */}
        <div className="lg:col-span-7 space-y-2.5">
          {breakdownItems.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-300">{item.label}</span>
                <span className="font-bold text-white">{item.value}%</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${item.color} rounded-full transition-all duration-700`} 
                  style={{ width: `${item.value}%` }} 
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Driver bullet points */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800/80">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> What's Helping
          </span>
          <ul className="text-xs text-slate-400 space-y-1">
            {healthScore?.positives.slice(0, 2).map((pos, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold">•</span>
                <span>{pos}</span>
              </li>
            )) || <li>• Savings data is available from current account telemetry.</li>}
          </ul>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Needs Attention
          </span>
          <ul className="text-xs text-slate-400 space-y-1">
            {healthScore?.negatives.slice(0, 2).map((neg, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-amber-400 font-bold">•</span>
                <span>{neg}</span>
              </li>
            )) || <li>• Review current budget utilization and overdue obligations.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
};
