import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { 
  Receipt, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Zap, 
  CreditCard, 
  Wifi, 
  Home, 
  Dumbbell, 
  X 
} from 'lucide-react';

export const BillsPage: React.FC = () => {
  const { bills, payBill, addBill } = useFinance();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('Utilities');
  const [autoPay, setAutoPay] = useState(false);

  const categories = ['Utilities', 'EMI', 'Bills', 'Rent', 'Subscription', 'Insurance', 'Other'];

  const getBillIcon = (name: string, category: string) => {
    const lower = (name + ' ' + category).toLowerCase();
    if (lower.includes('electric') || lower.includes('power')) return <Zap className="w-4 h-4 text-amber-400" />;
    if (lower.includes('internet') || lower.includes('broadband') || lower.includes('wifi')) return <Wifi className="w-4 h-4 text-sky-400" />;
    if (lower.includes('rent')) return <Home className="w-4 h-4 text-indigo-400" />;
    if (lower.includes('gym') || lower.includes('fitness')) return <Dumbbell className="w-4 h-4 text-emerald-400" />;
    return <CreditCard className="w-4 h-4 text-purple-400" />;
  };

  const filteredBills = bills.filter(b => {
    if (activeTab === 'upcoming') return b.status === 'Upcoming';
    if (activeTab === 'paid') return b.status === 'Paid';
    if (activeTab === 'overdue') return b.status === 'Overdue';
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount || !dueDate) return;

    addBill({
      name,
      amount: parseFloat(amount),
      dueDate,
      category,
      status: 'Upcoming',
      autoPay
    });

    setName('');
    setAmount('');
    setDueDate('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Bills & EMIs Manager</h1>
          <p className="text-sm text-slate-400 mt-1">Track recurring subscriptions, utility bills, and EMI commitments.</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Bill</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 inline-flex items-center gap-1 text-xs font-semibold">
        {['all', 'upcoming', 'paid', 'overdue'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl capitalize transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Bills Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBills.map((b) => {
          const isOverdue = b.status === 'Overdue';
          const isPaid = b.status === 'Paid';

          return (
            <div key={b.id} className={`p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-4 relative overflow-hidden ${isOverdue ? 'border-rose-500/40 bg-rose-950/10' : ''}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-slate-800 border border-slate-700/50">
                    {getBillIcon(b.name, b.category)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white">{b.name}</h3>
                    <p className="text-xs text-slate-400">{b.category}</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                  isPaid ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                  isOverdue ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                  'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  {b.status}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-2">
                <span className="text-xs text-slate-400">Due Date:</span>
                <span className="font-semibold text-xs text-slate-200 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {b.dueDate}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Amount Due</span>
                  <p className="text-xl font-extrabold text-white">₹{b.amount.toLocaleString('en-IN')}</p>
                </div>

                {!isPaid ? (
                  <button
                    onClick={() => payBill(b.id)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-colors"
                  >
                    Pay Now
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-emerald-400 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Paid</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Bill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="font-bold text-lg text-white">Schedule Recurring Payment</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Payment / Bill Title</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jio Fiber, Car Insurance, Laptop EMI"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="1200"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="autoPay"
                  checked={autoPay}
                  onChange={(e) => setAutoPay(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-0"
                />
                <label htmlFor="autoPay" className="text-slate-300 font-medium">Enable Bank Auto-Debit</label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all mt-4"
              >
                Schedule Bill
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
