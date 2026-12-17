import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { User as UserIcon, Sliders, RotateCcw } from 'lucide-react';
import { updateAnomalySensitivity, updateUser } from '../services/api';

export const SettingsPage: React.FC = () => {
  const { user, resetDemo, addToast, refreshData } = useFinance();
  const [name, setName] = useState(user?.name || 'Alex Morgan');
  const [email, setEmail] = useState(user?.email || 'alex.morgan@finova.ai');
  const [income, setIncome] = useState(user?.monthlyIncome || 0);
  const [sensitivity, setSensitivity] = useState(85);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUser({ name, email, monthlyIncome: income });
      await refreshData();
      addToast('success', 'Profile Updated', 'Saved user profile settings.');
    } catch {
      addToast('error', 'Profile Update Failed', 'The backend rejected the profile changes.');
    }
  };

  const handleSensitivityCommit = async () => {
    try {
      await updateAnomalySensitivity(sensitivity);
      addToast('success', 'Sensitivity Updated', `Anomaly threshold set to ${sensitivity}.`);
    } catch {
      addToast('error', 'Sensitivity Update Failed');
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">System Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Configure profile preferences, AI telemetry, and anomaly sensitivity thresholds.</p>
      </div>

      {/* Profile Form */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <UserIcon className="w-5 h-5 text-indigo-400" />
          <h3 className="font-bold text-base text-white">User Profile & Baseline</h3>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 font-semibold mb-1">Monthly Income Baseline (₹)</label>
            <input
              type="number"
              value={income}
              onChange={(e) => setIncome(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all"
          >
            Save Profile Changes
          </button>
        </form>
      </div>

      {/* Sensitivity Slider */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <Sliders className="w-5 h-5 text-rose-400" />
          <div>
            <h3 className="font-bold text-base text-white">Anomaly Detection Sensitivity</h3>
            <p className="text-xs text-slate-400">Statistical heuristic risk threshold trigger score</p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex justify-between font-semibold">
            <span className="text-slate-400">Trigger Threshold Score:</span>
            <span className="font-bold text-rose-400">{sensitivity} / 100</span>
          </div>

          <input
            type="range"
            min="50"
            max="95"
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
            onMouseUp={handleSensitivityCommit}
            onTouchEnd={handleSensitivityCommit}
            onKeyUp={handleSensitivityCommit}
            className="w-full accent-rose-500"
          />

          <p className="text-[11px] text-slate-400">
            Transactions scoring above {sensitivity} will trigger an automated critical security alert and prompt card shield action.
          </p>
        </div>
      </div>

      {/* Reset State Card */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-white">Reset Hackathon Demo State</h3>
            <p className="text-xs text-slate-400">Reload initial seed dataset (₹75,000 anomaly, food budget overrun, goals).</p>
          </div>

          <button
            onClick={resetDemo}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
