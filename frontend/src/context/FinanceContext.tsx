import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, HealthScore, Transaction, Budget, Bill, FinancialGoal, AnomalyAlert, NotificationItem, DashboardData, DebtData } from '../types';
import * as api from '../services/api';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

interface FinanceContextType {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: User | null;
  healthScore: HealthScore | null;
  dashboard: DashboardData | null;
  debt: DebtData | null;
  transactions: Transaction[];
  budgets: Budget[];
  bills: Bill[];
  goals: FinancialGoal[];
  anomalies: AnomalyAlert[];
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  toasts: Toast[];
  addToast: (type: Toast['type'], title: string, message?: string) => void;
  removeToast: (id: string) => void;
  refreshData: () => Promise<void>;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  updateTransaction: (id: string, tx: Omit<Transaction, 'id'>) => Promise<void>;
  addBudget: (b: Omit<Budget, 'id' | 'spent'>) => Promise<void>;
  addBill: (b: Omit<Bill, 'id'>) => Promise<void>;
  payBill: (id: string) => Promise<void>;
  addGoal: (g: Omit<FinancialGoal, 'id'>) => Promise<void>;
  resolveAnomaly: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<User | null>(null);
  const [healthScore, setHealthScore] = useState<HealthScore | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [debt, setDebt] = useState<DebtData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  };

  const addToast = (type: Toast['type'], title: string, message?: string) => {
    const id = 't_' + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => removeToast(id), 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const refreshData = async () => {
    setLoading(true);
    try {
      const [uData, hsData, dashboardData, debtData, txData, bData, billData, gData, anomData, notifData] = await Promise.all([
        api.fetchUser(),
        api.fetchHealthScore(),
        api.fetchDashboard(),
        api.fetchDebt(),
        api.fetchTransactions(),
        api.fetchBudgets(),
        api.fetchBills(),
        api.fetchGoals(),
        api.fetchAnomalies(),
        api.fetchNotifications(),
      ]);

      setUser(uData);
      setHealthScore(hsData);
      setDashboard(dashboardData);
      setDebt(debtData);
      setTransactions(txData);
      setBudgets(bData);
      setBills(billData);
      setGoals(gData);
      setAnomalies(anomData);
      setNotifications(notifData);
    } catch (error) {
      console.error('Failed to load financial data from API:', error);
      addToast('error', 'API Sync Error', 'Using local snapshot data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const addTransaction = async (tx: Omit<Transaction, 'id'>) => {
    try {
      const created = await api.createTransaction(tx);
      setTransactions(prev => [created, ...prev]);
      if (created.isAnomalous) {
        addToast('warning', 'Anomaly Flagged', `High risk transaction of ₹${created.amount.toLocaleString()} detected.`);
      } else {
        addToast('success', 'Transaction Added', `${created.merchant} - ₹${created.amount.toLocaleString()}`);
      }
      refreshData();
    } catch {
      addToast('error', 'Failed to add transaction');
    }
  };

  const removeTransaction = async (id: string) => {
    try {
      await api.deleteTransaction(id);
      setTransactions(prev => prev.filter(t => t.id !== id));
      addToast('info', 'Transaction Removed');
      refreshData();
    } catch {
      addToast('error', 'Failed to remove transaction');
    }
  };

  const updateTransaction = async (id: string, tx: Omit<Transaction, 'id'>) => {
    try {
      const updated = await api.updateTransaction(id, tx);
      setTransactions(prev => prev.map(item => item.id === id ? updated : item));
      addToast('success', 'Transaction Updated');
      await refreshData();
    } catch {
      addToast('error', 'Failed to update transaction');
    }
  };

  const addBudget = async (b: Omit<Budget, 'id' | 'spent'>) => {
    try {
      const created = await api.createBudget(b);
      setBudgets(prev => [...prev, created]);
      addToast('success', 'Budget Created', `${created.category} - ₹${created.planned.toLocaleString()}`);
    } catch {
      addToast('error', 'Failed to create budget');
    }
  };

  const addBill = async (b: Omit<Bill, 'id'>) => {
    try {
      const created = await api.createBill(b);
      setBills(prev => [...prev, created]);
      addToast('success', 'Bill Scheduled', `${created.name} due ${created.dueDate}`);
    } catch {
      addToast('error', 'Failed to schedule bill');
    }
  };

  const payBill = async (id: string) => {
    try {
      const res = await api.payBill(id);
      setBills(prev => prev.map(b => b.id === id ? { ...b, status: 'Paid' } : b));
      addToast('success', 'Bill Paid Successfully', `Paid ₹${res.bill.amount.toLocaleString()} for ${res.bill.name}`);
      refreshData();
    } catch {
      addToast('error', 'Failed to process bill payment');
    }
  };

  const addGoal = async (g: Omit<FinancialGoal, 'id'>) => {
    try {
      const created = await api.createGoal(g);
      setGoals(prev => [...prev, created]);
      addToast('success', 'Financial Goal Created', `${created.title} (Target: ₹${created.targetAmount.toLocaleString()})`);
    } catch {
      addToast('error', 'Failed to create financial goal');
    }
  };

  const resolveAnomaly = async (id: string) => {
    try {
      await api.resolveAnomaly(id);
      setAnomalies(prev => prev.map(a => a.id === id ? { ...a, status: 'Resolved' } : a));
      addToast('success', 'Anomaly Resolved', 'Marked transaction as safe.');
    } catch {
      addToast('error', 'Failed to resolve anomaly');
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      console.error('Failed to mark notification read:', error);
    }
  };

  const resetDemo = async () => {
    try {
      await api.resetDemoData();
      addToast('info', 'Demo Reset Complete', 'Loaded initial demo dataset.');
      refreshData();
    } catch {
      addToast('error', 'Failed to reset demo data');
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <FinanceContext.Provider value={{
      theme, toggleTheme, user, healthScore, dashboard, debt, transactions, budgets, bills, goals,
      anomalies, notifications, unreadCount, loading, toasts, addToast, removeToast,
      refreshData, addTransaction, removeTransaction, updateTransaction, addBudget, addBill, payBill,
      addGoal, resolveAnomaly, markNotificationRead, resetDemo, searchQuery, setSearchQuery,
      currentTab, setCurrentTab
    }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error('useFinance must be used within a FinanceProvider');
  return context;
};
