import React, { useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import { 
  Plus, 
  Search, 
  ArrowDownRight, 
  ArrowUpRight, 
  Trash2, 
  Pencil,
  ShieldAlert, 
  Sparkles,
  X,
  TrendingUp,
  TrendingDown,
  BarChart2
} from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  const { transactions, addTransaction, updateTransaction, removeTransaction, searchQuery } = useFinance();
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date-desc');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [editingTransactionDate, setEditingTransactionDate] = useState('');

  // Form State
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState('Food');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [description, setDescription] = useState('');

  const categories = [
    'Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 
    'Healthcare', 'Education', 'Rent', 'Travel', 'Salary', 'Freelance', 'Other'
  ];

  // Auto-categorization helper
  const handleMerchantChange = (val: string) => {
    setMerchant(val);
    const lower = val.toLowerCase();
    if (lower.includes('swiggy') || lower.includes('zomato') || lower.includes('starbucks') || lower.includes('restaurant')) {
      setCategory('Food');
    } else if (lower.includes('uber') || lower.includes('metro') || lower.includes('fuel') || lower.includes('petrol')) {
      setCategory('Transport');
    } else if (lower.includes('amazon') || lower.includes('flipkart') || lower.includes('myntra')) {
      setCategory('Shopping');
    } else if (lower.includes('netflix') || lower.includes('cinema') || lower.includes('spotify')) {
      setCategory('Entertainment');
    } else if (lower.includes('rent') || lower.includes('apartment')) {
      setCategory('Rent');
    } else if (lower.includes('salary') || lower.includes('payroll')) {
      setCategory('Salary');
      setType('income');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant || !amount) return;

    addTransaction({
      merchant,
      amount: parseFloat(amount),
      type,
      category,
      paymentMethod,
      description: description || `${type === 'income' ? 'Income from' : 'Payment to'} ${merchant}`,
      date: new Date().toISOString()
    });

    setMerchant('');
    setAmount('');
    setDescription('');
    setIsAddModalOpen(false);
  };

  const beginEdit = (transaction: typeof transactions[number]) => {
    setEditingTransactionId(transaction.id);
    setEditingTransactionDate(transaction.date);
    setMerchant(transaction.merchant);
    setAmount(String(transaction.amount));
    setType(transaction.type);
    setCategory(transaction.category);
    setPaymentMethod(transaction.paymentMethod);
    setDescription(transaction.description);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTransactionId || !merchant || !amount) return;
    updateTransaction(editingTransactionId, {
      merchant,
      amount: parseFloat(amount),
      type,
      category,
      paymentMethod,
      description,
      date: editingTransactionDate
    });
    setEditingTransactionId(null);
  };

  // Filtering & Sorting
  let filtered = transactions.filter(t => {
    const matchesSearch = 
      t.merchant.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category.toLowerCase() === filterCategory.toLowerCase();

    return matchesSearch && matchesType && matchesCategory;
  });

  if (sortBy === 'amount-high') {
    filtered.sort((a, b) => b.amount - a.amount);
  } else if (sortBy === 'amount-low') {
    filtered.sort((a, b) => a.amount - b.amount);
  } else {
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // Live summary stats for the filtered view
  const filteredIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const filteredExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const filteredNet = filteredIncome - filteredExpense;

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Transactions</h1>
          <p className="text-sm text-slate-400 mt-1">Manage and audit your complete financial transaction ledger.</p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Live Summary Stats Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Income</p>
            <p className="text-sm font-extrabold text-emerald-400">+₹{filteredIncome.toLocaleString('en-IN')}</p>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Expenses</p>
            <p className="text-sm font-extrabold text-rose-400">-₹{filteredExpense.toLocaleString('en-IN')}</p>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex items-center gap-3">
          <div className={`p-2 rounded-xl shrink-0 ${filteredNet >= 0 ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
            <BarChart2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Net</p>
            <p className={`text-sm font-extrabold ${filteredNet >= 0 ? 'text-indigo-400' : 'text-amber-400'}`}>
              {filteredNet >= 0 ? '+' : ''}₹{filteredNet.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Type Filter Buttons */}
          <div className="p-1 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center gap-1 text-xs font-semibold">
            {['all', 'expense', 'income'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-xl capitalize transition-all ${
                  filterType === t ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Category Dropdown */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3">
          {/* Transaction count */}
          <span className="text-xs font-semibold text-slate-500">
            Showing <span className="text-slate-300">{filtered.length}</span> of {transactions.length}
          </span>
          {/* Sort Select */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="date-desc">Newest First</option>
            <option value="amount-high">Highest Amount</option>
            <option value="amount-low">Lowest Amount</option>
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="p-4">Transaction / Merchant</th>
                <th className="p-4">Category</th>
                <th className="p-4">Date</th>
                <th className="p-4">Payment Method</th>
                <th className="p-4 text-right">Amount</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="py-16 flex flex-col items-center gap-3 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center">
                        <Search className="w-7 h-7 text-slate-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-300">No transactions found</p>
                        <p className="text-[11px] text-slate-500 mt-1">Try adjusting your filters or search query.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr 
                    key={t.id}
                    className={`hover:bg-slate-800/40 transition-colors ${t.isAnomalous ? 'bg-rose-950/15' : ''}`}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 ${
                          t.type === 'income' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          t.isAnomalous ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                          'bg-slate-800 text-slate-300'
                        }`}>
                          {t.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{t.merchant}</span>
                            {t.isAnomalous && (
                              <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3" /> ANOMALY ({t.riskLevel})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.description}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-xl bg-slate-800 text-slate-300 text-[11px] font-semibold border border-slate-700/50">
                        {t.category}
                      </span>
                    </td>

                    <td className="p-4 text-slate-400">
                      {new Date(t.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td className="p-4 text-slate-400">{t.paymentMethod}</td>

                    <td className={`p-4 text-right font-extrabold text-sm ${t.type === 'income' ? 'text-emerald-400' : t.isAnomalous ? 'text-rose-400' : 'text-white'}`}>
                      {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                    </td>

                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {!t.billId && (
                          <button
                            onClick={() => beginEdit(t)}
                            className="p-2 rounded-xl text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
                            title="Edit Transaction"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {!t.billId && (
                          <button
                            onClick={() => removeTransaction(t.id)}
                            className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete Transaction"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Transaction Modal */}
      {editingTransactionId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="font-bold text-lg text-white">Edit Transaction</h3>
              <button onClick={() => setEditingTransactionId(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value === 'income' ? 'income' : 'expense')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                {categories.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <button type="submit" className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <h3 className="font-bold text-lg text-white">Add New Transaction</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Merchant / Payee Name</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={merchant}
                    onChange={(e) => handleMerchantChange(e.target.value)}
                    placeholder="e.g. Swiggy, Amazon, Salary"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                  <div title="Smart Auto-Categorization Active" className="absolute right-3 top-1/2 -translate-y-1/2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                  </div>
                </div>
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
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value === 'income' ? 'income' : 'expense')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="UPI / GPay">UPI / GPay</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="NetBanking">NetBanking</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes about this transaction"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all mt-4"
              >
                Save Transaction
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
