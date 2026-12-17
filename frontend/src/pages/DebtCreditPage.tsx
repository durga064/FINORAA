import React, { useEffect, useState } from 'react';
import { Landmark, Plus, CreditCard, ArrowDownLeft, ArrowUpRight, Trash2, Pencil, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { DebtData } from '../types';
import * as api from '../services/api';

type DebtType = 'loans' | 'cards' | 'lent' | 'borrowed';

function formatINR(value: number) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export const DebtCreditPage: React.FC = () => {
  const { addToast, refreshData } = useFinance();
  const [data, setData] = useState<DebtData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formType, setFormType] = useState<DebtType | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [repayTarget, setRepayTarget] = useState<{ type: DebtType; id: string; title: string; remaining: number } | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [principalAmount, setPrincipalAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [repayDate, setRepayDate] = useState(new Date().toISOString().slice(0, 10));
  const [repaymentKey, setRepaymentKey] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.fetchDebt());
    } catch {
      setError('Unable to load debt and credit records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = (type: DebtType) => {
    setFormType(type);
    setEditingId(null);
    setForm({});
  };

  const openEdit = (type: DebtType, record: { id: string } & Record<string, unknown>) => {
    const next: Record<string, string> = {};
    Object.entries(record).forEach(([key, value]) => {
      if (!['id', 'repaymentHistory'].includes(key) && value !== undefined && value !== null) {
        next[key] = String(value);
      }
    });
    setFormType(type);
    setEditingId(record.id);
    setForm(next);
  };

  const submitRecord = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formType) return;
    const body: Record<string, unknown> = {};
    Object.entries(form).forEach(([key, value]) => {
      if (value !== '') {
        body[key] = ['originalAmount', 'currentOutstandingAmount', 'interestRate', 'emiAmount',
          'outstandingBalance', 'creditLimit', 'amountLent', 'amountReceived',
          'amountBorrowed', 'outstandingAmount'].includes(key)
          ? Number(value)
          : value;
      }
    });
    try {
      if (editingId) await api.updateDebtRecord(formType, editingId, body);
      else await api.createDebtRecord(formType, body);
      await load();
      await refreshData();
      addToast('success', editingId ? 'Debt Record Updated' : 'Debt Record Added');
      setFormType(null);
      setEditingId(null);
      setForm({});
    } catch {
      addToast('error', 'Debt operation failed', 'Check required fields and amounts.');
    }
  };

  const removeRecord = async (type: DebtType, id: string) => {
    try {
      await api.deleteDebtRecord(type, id);
      await load();
      await refreshData();
      addToast('success', 'Debt Record Deleted');
    } catch {
      addToast('error', 'Failed to delete debt record');
    }
  };

  const openRepayment = (type: DebtType, id: string, title: string, remaining: number) => {
    setRepayTarget({ type, id, title, remaining });
    setRepayAmount('');
    setPrincipalAmount('');
    setInterestAmount('');
    setRepayDate(new Date().toISOString().slice(0, 10));
    setRepaymentKey(globalThis.crypto?.randomUUID?.() || `repayment_${id}_${Date.now()}`);
  };

  const submitRepayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!repayTarget) return;
    const amount = Number(repayAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      addToast('error', 'Invalid repayment amount');
      return;
    }
    const body: Record<string, unknown> = {
      amount,
      date: `${repayDate}T12:00:00+05:30`
    };
    if (repayTarget.type !== 'lent') {
      body.principalAmount = principalAmount === '' ? amount : Number(principalAmount);
      body.interestAmount = interestAmount === '' ? 0 : Number(interestAmount);
    }
    try {
      await api.repayDebt(repayTarget.type, repayTarget.id, body, repaymentKey);
      await load();
      await refreshData();
      addToast('success', 'Repayment Recorded');
      setRepayTarget(null);
      setRepaymentKey('');
    } catch {
      addToast('error', 'Repayment failed', 'Verify balance and remaining amount.');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16 text-xs text-slate-400">Loading debt and credit records...</div>;
  }

  if (error) {
    return <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 text-sm text-rose-300">{error}</div>;
  }

  const summary = data?.summary;

  const summaryCards = [
    { label: 'Outstanding Loans', value: summary?.totalOutstandingLoans || 0, icon: Landmark, color: 'text-indigo-400' },
    { label: 'Credit Card Dues', value: summary?.totalCreditCardDues || 0, icon: CreditCard, color: 'text-amber-400' },
    { label: 'Money Borrowed', value: summary?.totalMoneyBorrowed || 0, icon: ArrowUpRight, color: 'text-rose-400' },
    { label: 'Receivables', value: summary?.totalReceivables || 0, icon: ArrowDownLeft, color: 'text-emerald-400' },
  ];

  const renderActions = (type: DebtType, record: { id: string; [key: string]: any }, remaining: number) => (
    <div className="flex items-center justify-end gap-2">
      {remaining > 0 && (
        <button
          onClick={() => openRepayment(type, record.id, String(record.name || record.borrowerName || record.lender || 'Record'), remaining)}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
        >
          Repay
        </button>
      )}
      <button onClick={() => openEdit(type, record)} title="Edit" className="p-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10">
        <Pencil className="w-4 h-4" />
      </button>
      <button onClick={() => removeRecord(type, record.id)} title="Delete" className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white">Debt & Credit</h1>
        <p className="text-sm text-slate-400 mt-1">Track liabilities, credit dues and money lent or borrowed.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(item => (
          <div key={item.label} className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">{item.label}</span>
              <item.icon className={`w-4 h-4 ${item.color}`} />
            </div>
            <p className="mt-3 text-2xl font-extrabold text-white">{formatINR(item.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400">Total Liabilities</p>
          <p className="mt-2 text-2xl font-extrabold text-rose-400">{formatINR(summary?.totalLiabilities || 0)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Loans + credit cards + money borrowed</p>
        </div>
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400">Net Debt Position</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-400">{formatINR(summary?.netDebtPosition || 0)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Liabilities minus receivables</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ['loans', 'Add Loan'],
          ['cards', 'Add Credit Card'],
          ['lent', 'Add Money Lent'],
          ['borrowed', 'Add Money Borrowed']
        ] as [DebtType, string][]).map(([type, label]) => (
          <button key={type} onClick={() => openCreate(type)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            <Plus className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <DebtSection title="Loans" records={data?.loans || []} type="loans" empty="No loans recorded." renderActions={renderActions} />
      <DebtSection title="Credit Cards" records={data?.cards || []} type="cards" empty="No credit cards recorded." renderActions={renderActions} />
      <DebtSection title="Money Lent" records={data?.moneyLent || []} type="lent" empty="No money lent recorded." renderActions={renderActions} />
      <DebtSection title="Money Borrowed" records={data?.moneyBorrowed || []} type="borrowed" empty="No money borrowed recorded." renderActions={renderActions} />

      {formType && (
        <DebtForm
          type={formType}
          editing={Boolean(editingId)}
          values={form}
          setValues={setForm}
          onSubmit={submitRecord}
          onClose={() => { setFormType(null); setEditingId(null); setForm({}); }}
        />
      )}

      {repayTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-white">Record Repayment</h3>
                <p className="text-xs text-slate-400">{repayTarget.title} · Remaining {formatINR(repayTarget.remaining)}</p>
              </div>
              <button onClick={() => setRepayTarget(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={submitRepayment} className="space-y-3 text-xs">
              <input required min="0.01" step="0.01" type="number" value={repayAmount} onChange={event => setRepayAmount(event.target.value)} placeholder="Total payment (₹)" className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white" />
              {repayTarget.type !== 'lent' && (
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min="0" step="0.01" value={principalAmount} onChange={event => setPrincipalAmount(event.target.value)} placeholder="Principal (₹)" className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white" />
                  <input type="number" min="0" step="0.01" value={interestAmount} onChange={event => setInterestAmount(event.target.value)} placeholder="Interest (₹)" className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white" />
                </div>
              )}
              <input required type="date" value={repayDate} onChange={event => setRepayDate(event.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white" />
              <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold">Record Repayment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface DebtSectionProps {
  title: string;
  type: DebtType;
  records: Array<{ id: string; [key: string]: any }>;
  empty: string;
  renderActions: (type: DebtType, record: { id: string; [key: string]: any }, remaining: number) => React.ReactNode;
}

const DebtSection: React.FC<DebtSectionProps> = ({ title, type, records, empty, renderActions }) => {
  const remainingFor = (record: Record<string, unknown>) => Number(
    type === 'loans' ? record.currentOutstandingAmount :
    type === 'cards' ? record.outstandingBalance :
    type === 'lent' ? record.remainingReceivable :
    record.outstandingAmount
  ) || 0;
  return (
    <div className="space-y-3">
      <h2 className="font-bold text-lg text-white">{title}</h2>
      {records.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500">{empty}</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {records.map(record => (
            <div key={record.id} className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h3 className="font-bold text-white">{String(record.name || record.borrowerName || record.lender || 'Debt Record')}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {type === 'loans' ? `Lender: ${String(record.lender || '-')}` :
                     type === 'cards' ? `Due: ${String(record.paymentDueDate || '-')}` :
                     type === 'lent' ? `Lent: ${formatINR(Number(record.amountLent || 0))}` :
                     `Lender: ${String(record.lender || '-')}`}
                  </p>
                </div>
                {renderActions(type, record, remainingFor(record))}
              </div>
              <p className="mt-4 text-xl font-extrabold text-white">{formatINR(remainingFor(record))}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                {type === 'lent' ? 'Remaining receivable' : 'Outstanding'}
              </p>
              {Array.isArray(record.repaymentHistory) && record.repaymentHistory.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
                  {record.repaymentHistory.slice(0, 3).map((item: Record<string, unknown>) => (
                    <div key={String(item.id)} className="flex justify-between">
                      <span>{String(item.date)}</span>
                      <span>{formatINR(Number(item.amount || 0))}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface DebtFormProps {
  type: DebtType;
  editing: boolean;
  values: Record<string, string>;
  setValues: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onSubmit: (event: React.FormEvent) => void;
  onClose: () => void;
}

const DebtForm: React.FC<DebtFormProps> = ({ type, editing, values, setValues, onSubmit, onClose }) => {
  const fields: Record<DebtType, Array<[string, string, string, boolean?]>> = {
    loans: [['name', 'Loan name', 'text', true], ['lender', 'Lender', 'text', true], ['originalAmount', 'Original amount', 'number', true], ['currentOutstandingAmount', 'Outstanding amount', 'number'], ['interestRate', 'Interest rate (%)', 'number'], ['emiAmount', 'EMI amount', 'number'], ['nextPaymentDate', 'Next payment date', 'date']],
    cards: [['name', 'Card name', 'text', true], ['outstandingBalance', 'Outstanding balance', 'number', true], ['creditLimit', 'Credit limit', 'number'], ['paymentDueDate', 'Payment due date', 'date', true]],
    lent: [['borrowerName', 'Person or organization', 'text', true], ['amountLent', 'Amount lent', 'number', true], ['lentDate', 'Lent date', 'date', true], ['expectedRepaymentDate', 'Expected repayment date', 'date'], ['amountReceived', 'Amount already received', 'number']],
    borrowed: [['lender', 'Lender', 'text', true], ['amountBorrowed', 'Amount borrowed', 'number', true], ['outstandingAmount', 'Outstanding amount', 'number'], ['expectedRepaymentDate', 'Expected repayment date', 'date']]
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-white">{editing ? 'Edit' : 'Add'} {type === 'lent' ? 'Money Lent' : type === 'borrowed' ? 'Money Borrowed' : type === 'cards' ? 'Credit Card' : 'Loan'}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3 text-xs">
          {fields[type].map(([key, label, inputType, required]) => (
            <div key={key}>
              <label className="block text-slate-400 mb-1">{label}</label>
              <input
                required={Boolean(required)}
                type={inputType}
                step={inputType === 'number' ? '0.01' : undefined}
                min={inputType === 'number' ? '0' : undefined}
                value={values[key] || ''}
                onChange={event => setValues(previous => ({ ...previous, [key]: event.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
          ))}
          <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold">{editing ? 'Save Changes' : 'Add Record'}</button>
        </form>
      </div>
    </div>
  );
};

