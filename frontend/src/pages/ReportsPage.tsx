import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { Download, Printer } from 'lucide-react';
import { fetchReport } from '../services/api';
import { ReportData, ReportPeriod } from '../types';
import { escapeCsvValue } from '../utils/report';

export const ReportsPage: React.FC = () => {
  const { user, addToast } = useFinance();
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [report, setReport] = useState<ReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    let active = true;
    setReportLoading(true);
    setReportError('');
    fetchReport(period)
      .then(data => {
        if (active) setReport(data);
      })
      .catch(() => {
        if (active) setReportError('Unable to load the selected report period.');
      })
      .finally(() => {
        if (active) setReportLoading(false);
      });
    return () => { active = false; };
  }, [period]);

  const transactions = report?.transactions || [];
  const budgets = report?.budgets || [];
  const goals = report?.goals || [];
  const totalIncome = report?.totalIncome ?? 0;
  const totalExpense = report?.totalExpense ?? 0;
  const netSavings = report?.netSavings ?? 0;

  const handleExportCSV = () => {
    const headers = [['ID', 'Date', 'Merchant', 'Amount', 'Type', 'Category', 'PaymentMethod', 'Description']]
      .map(row => row.map(escapeCsvValue).join(',')).join('\n') + '\n';
    const rows = transactions.map(t =>
      [t.id, t.date, t.merchant, t.amount, t.type, t.category, t.paymentMethod, t.description]
        .map(escapeCsvValue).join(',')
    );
    const blob = new Blob([...headers, ...rows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const reportYear = report?.startDate
      ? new Date(report.startDate).getFullYear()
      : new Date().getFullYear();
    a.download = `Finova_Financial_Report_${period}_${reportYear}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    addToast('success', 'CSV Exported', 'Financial report downloaded.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Financial Reports & Statements</h1>
          <p className="text-sm text-slate-400 mt-1">Audit-ready monthly, quarterly, and annual financial intelligence reports.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF Report</span>
          </button>
        </div>
      </div>

      {/* Period Selector */}
      <div className="p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 inline-flex items-center gap-1 text-xs font-semibold">
        {(['monthly', 'quarterly', 'yearly'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-xl capitalize transition-all ${
              period === p ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            {p} Report
          </button>
        ))}
      </div>

      {reportLoading && (
        <p className="text-xs text-slate-400">Loading {period} report...</p>
      )}
      {reportError && (
        <p className="text-xs text-rose-400">{reportError}</p>
      )}

      {/* Printable Report Document Card */}
      <div className="p-8 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-2xl space-y-8 print:bg-white print:text-black">
        {/* Report Document Title */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Finova AI Intelligent Report</span>
            <h2 className="text-2xl font-extrabold text-white capitalize">{period} Financial Audit Statement</h2>
            <p className="text-xs text-slate-400 mt-1">Generated on {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })} for {user?.name || 'Alex Morgan'}</p>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              VERIFIED STATEMENT
            </span>
          </div>
        </div>

        {/* 3 Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Gross Cash Inflow</span>
            <h3 className="text-2xl font-extrabold text-emerald-400 mt-1">₹{totalIncome.toLocaleString('en-IN')}</h3>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Total Cash Outflow</span>
            <h3 className="text-2xl font-extrabold text-rose-400 mt-1">₹{totalExpense.toLocaleString('en-IN')}</h3>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-xs text-slate-400 font-semibold">Net Retained Savings</span>
            <h3 className="text-2xl font-extrabold text-indigo-400 mt-1">₹{netSavings.toLocaleString('en-IN')}</h3>
          </div>
        </div>

        {/* Budget Performance Table */}
        <div className="space-y-3">
          <h3 className="font-bold text-base text-white">Budget Adherence Breakdown</h3>
          <div className="rounded-2xl border border-slate-800 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 border-b border-slate-800 font-bold text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Category</th>
                  <th className="p-3">Planned</th>
                  <th className="p-3">Actual Spent</th>
                  <th className="p-3">Adherence Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {budgets.map(b => (
                  <tr key={b.id}>
                    <td className="p-3 font-semibold text-white">{b.category}</td>
                    <td className="p-3 text-slate-300">₹{b.planned.toLocaleString('en-IN')}</td>
                    <td className="p-3 text-slate-300">₹{b.spent.toLocaleString('en-IN')}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        b.spent > b.planned ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {b.spent > b.planned ? 'OVER BUDGET' : 'WITHIN LIMIT'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Goals Progress Summary */}
        <div className="space-y-3">
          <h3 className="font-bold text-base text-white">Active Goal Performance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {goals.map(g => (
              <div key={g.id} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
                <h4 className="font-bold text-sm text-white">{g.title}</h4>
                <p className="text-xs text-slate-400">Target: ₹{g.targetAmount.toLocaleString('en-IN')}</p>
                <p className="text-xs font-bold text-indigo-400">{Math.round((g.currentAmount/g.targetAmount)*100)}% Completed</p>
              </div>
            ))}
          </div>
        </div>

        {/* Disclaimer Note */}
        <div className="pt-6 border-t border-slate-800 text-[11px] text-slate-500 space-y-1">
          <p className="font-bold text-slate-400">Security & Regulatory Disclaimer</p>
          <p>
            Finova AI provides informational insights based on user-provided financial data and standard mathematical heuristics. It is not a licensed financial advisory service.
          </p>
        </div>
      </div>
    </div>
  );
};
