import React from 'react';
import { useFinance } from '../context/FinanceContext';
import { 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  ShieldCheck
} from 'lucide-react';

export const AnomaliesPage: React.FC = () => {
  const { anomalies, resolveAnomaly, setCurrentTab } = useFinance();

  const activeAnomalies = anomalies.filter(a => a.status !== 'Resolved');
  const resolvedAnomalies = anomalies.filter(a => a.status === 'Resolved');

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Transaction Anomaly Detection</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold">
              Statistical Risk Heuristic
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">Explainable statistical detection for abnormal amounts, new categories, frequency, and transaction time.</p>
        </div>

        <button 
          onClick={() => setCurrentTab('assistant')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ask AI Anomaly Diagnosis</span>
        </button>
      </div>

      {/* Model Status Banner */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-white">
              {activeAnomalies.length} Flagged {activeAnomalies.length === 1 ? 'Alert' : 'Alerts'}
            </h3>
            <p className="text-xs text-slate-400">Action Required</p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Algorithm</span>
          <p className="font-bold text-white">Statistical median and frequency heuristic</p>
          <p className="text-[11px] text-slate-400">Uses historical category medians, frequency, amount ratios, and time of day. This is not IsolationForest ML.</p>
        </div>

        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Security State</span>
          <p className="font-bold text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Card Shield Active</span>
          </p>
          <p className="text-[11px] text-slate-400">Auto-lock rule ready if risk score exceeds 90.</p>
        </div>
      </div>

      {/* Active Anomalies List */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-white flex items-center gap-2">
          <span>Active Flagged Anomalies</span>
          {activeAnomalies.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          )}
        </h3>

        {activeAnomalies.length === 0 ? (
          <div className="p-12 rounded-3xl bg-slate-900/90 border border-slate-800/80 text-center space-y-3">
            <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
            <h4 className="font-bold text-base text-white">No Suspicious Transactions Detected</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Your account transactions are operating within normal baseline standard deviation limits.
            </p>
          </div>
        ) : (
          activeAnomalies.map((anom) => (
            <div 
              key={anom.id}
              className="p-6 rounded-3xl bg-slate-900/90 border border-rose-500/40 shadow-2xl space-y-4 relative overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center font-bold text-lg shrink-0">
                    ⚠️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-lg text-white">{anom.merchant}</h4>
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full uppercase ${
                        anom.riskLevel === 'Critical' ? 'bg-rose-500 text-white' : 'bg-amber-500 text-slate-950'
                      }`}>
                        {anom.riskLevel} RISK ({anom.riskScore}/100)
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">Flagged on {new Date(anom.flaggedAt).toLocaleString('en-IN')}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Flagged Amount</span>
                  <p className="text-2xl font-extrabold text-rose-400">₹{anom.amount.toLocaleString('en-IN')}</p>
                </div>
              </div>

              {/* Anomaly Reason & Diagnosis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                  <span className="font-bold text-slate-300 uppercase text-[10px] tracking-wider text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Detection Diagnosis
                  </span>
                  <p className="text-slate-300 leading-relaxed">{anom.reason}</p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 space-y-1.5">
                  <span className="font-bold text-indigo-300 uppercase text-[10px] tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Recommended Mitigation
                  </span>
                  <p className="text-slate-300 leading-relaxed">{anom.recommendedAction}</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-between">
                <p className="text-xs text-slate-500">Is this transaction recognized by you?</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => resolveAnomaly(anom.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark as Safe / Recognized</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Resolved Anomalies History */}
      {resolvedAnomalies.length > 0 && (
        <div className="space-y-3 pt-6 border-t border-slate-800">
          <h4 className="font-bold text-sm text-slate-400">Resolved Audit History</h4>
          <div className="space-y-2">
            {resolvedAnomalies.map((a) => (
              <div key={a.id} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold text-white">{a.merchant}</span>
                  <span>— ₹{a.amount.toLocaleString('en-IN')}</span>
                </div>
                <span className="text-emerald-400 font-semibold">Resolved as Recognized</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
