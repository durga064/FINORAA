import { User, HealthScore, Transaction, Budget, Bill, FinancialGoal, AnomalyAlert, NotificationItem, DashboardData, ReportPeriod, ReportData, DebtData } from '../types';

const API_BASE = '/api';

export async function fetchUser(): Promise<User> {
  const res = await fetch(`${API_BASE}/user`);
  if (!res.ok) throw new Error('Failed to fetch user profile');
  return res.json();
}

export async function updateUser(profile: Partial<User>): Promise<User> {
  const res = await fetch(`${API_BASE}/user`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error('Failed to update user profile');
  return res.json();
}

export async function fetchHealthScore(): Promise<HealthScore> {
  const res = await fetch(`${API_BASE}/health-score`);
  if (!res.ok) throw new Error('Failed to fetch health score');
  return res.json();
}

export async function fetchDashboard(): Promise<DashboardData> {
  const res = await fetch(`${API_BASE}/dashboard`);
  if (!res.ok) throw new Error('Failed to fetch dashboard data');
  return res.json();
}

export async function fetchReport(period: ReportPeriod, referenceDate?: string): Promise<ReportData> {
  const params = referenceDate ? `?date=${encodeURIComponent(referenceDate)}` : '';
  const res = await fetch(`${API_BASE}/reports/${period}${params}`);
  if (!res.ok) throw new Error('Failed to fetch financial report');
  return res.json();
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const res = await fetch(`${API_BASE}/transactions`);
  if (!res.ok) throw new Error('Failed to fetch transactions');
  return res.json();
}

export async function createTransaction(tx: Omit<Transaction, 'id'>): Promise<Transaction> {
  const res = await fetch(`${API_BASE}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tx),
  });
  if (!res.ok) throw new Error('Failed to create transaction');
  return res.json();
}

export async function deleteTransaction(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/transactions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete transaction');
}

export async function updateTransaction(id: string, tx: Omit<Transaction, 'id'>): Promise<Transaction> {
  const res = await fetch(`${API_BASE}/transactions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tx),
  });
  if (!res.ok) throw new Error('Failed to update transaction');
  return res.json();
}

export async function fetchBudgets(): Promise<Budget[]> {
  const res = await fetch(`${API_BASE}/budgets`);
  if (!res.ok) throw new Error('Failed to fetch budgets');
  return res.json();
}

export async function createBudget(budget: Omit<Budget, 'id' | 'spent'>): Promise<Budget> {
  const res = await fetch(`${API_BASE}/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(budget),
  });
  if (!res.ok) throw new Error('Failed to create budget');
  return res.json();
}

export async function fetchAutoSuggestBudgets(monthlyIncome: number): Promise<Partial<Budget>[]> {
  const res = await fetch(`${API_BASE}/budgets/auto-suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ monthlyIncome }),
  });
  if (!res.ok) throw new Error('Failed to auto-suggest budgets');
  return res.json();
}

export async function fetchBills(): Promise<Bill[]> {
  const res = await fetch(`${API_BASE}/bills`);
  if (!res.ok) throw new Error('Failed to fetch bills');
  return res.json();
}

export async function createBill(bill: Omit<Bill, 'id'>): Promise<Bill> {
  const res = await fetch(`${API_BASE}/bills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bill),
  });
  if (!res.ok) throw new Error('Failed to create bill');
  return res.json();
}

export async function payBill(id: string): Promise<{ success: boolean; bill: Bill }> {
  const res = await fetch(`${API_BASE}/bills/${id}/pay`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to pay bill');
  return res.json();
}

export async function fetchGoals(): Promise<FinancialGoal[]> {
  const res = await fetch(`${API_BASE}/goals`);
  if (!res.ok) throw new Error('Failed to fetch goals');
  return res.json();
}

export async function createGoal(goal: Omit<FinancialGoal, 'id'>): Promise<FinancialGoal> {
  const res = await fetch(`${API_BASE}/goals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(goal),
  });
  if (!res.ok) throw new Error('Failed to create goal');
  return res.json();
}

export async function contributeToGoal(id: string, amount: number, idempotencyKey: string): Promise<FinancialGoal & { duplicate?: boolean }> {
  const res = await fetch(`${API_BASE}/goals/${id}/contribute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify({ amount, idempotencyKey }),
  });
  if (!res.ok) throw new Error('Failed to contribute to goal');
  return res.json();
}


export async function fetchAnomalies(): Promise<AnomalyAlert[]> {
  const res = await fetch(`${API_BASE}/anomalies`);
  if (!res.ok) throw new Error('Failed to fetch anomalies');
  return res.json();
}

export async function resolveAnomaly(id: string): Promise<{ success: boolean; anomaly: AnomalyAlert }> {
  const res = await fetch(`${API_BASE}/anomalies/${id}/resolve`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to resolve anomaly');
  return res.json();
}

export async function sendAIChat(message: string): Promise<{ answer: string; dataSummary?: Record<string, string | number | boolean | null | undefined>; explanationType?: 'deterministic' }> {
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error('Failed to communicate with AI service');
  return res.json();
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const res = await fetch(`${API_BASE}/notifications`);
  if (!res.ok) throw new Error('Failed to fetch notifications');
  return res.json();
}

export async function markNotificationRead(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/notifications/${id}/read`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to mark notification read');
}

export async function resetDemoData(): Promise<void> {
  const res = await fetch(`${API_BASE}/demo/reset`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to reset demo data');
}

export async function updateAnomalySensitivity(value: number): Promise<{ anomalySensitivity: number }> {
  const res = await fetch(`${API_BASE}/settings/anomaly-sensitivity`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error('Failed to update anomaly sensitivity');
  return res.json();
}

export async function fetchDebt(): Promise<DebtData> {
  const res = await fetch(`${API_BASE}/debt`);
  if (!res.ok) throw new Error('Failed to fetch debt and credit records');
  return res.json();
}

async function debtMutation(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${API_BASE}/debt${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error('Debt operation failed');
  return res.json();
}

export async function createDebtRecord(type: 'loans' | 'cards' | 'lent' | 'borrowed', body: Record<string, unknown>): Promise<unknown> {
  return debtMutation(`/${type}`, 'POST', body);
}

export async function updateDebtRecord(type: 'loans' | 'cards' | 'lent' | 'borrowed', id: string, body: Record<string, unknown>): Promise<unknown> {
  return debtMutation(`/${type}/${id}`, 'PUT', body);
}

export async function deleteDebtRecord(type: 'loans' | 'cards' | 'lent' | 'borrowed', id: string): Promise<unknown> {
  return debtMutation(`/${type}/${id}`, 'DELETE');
}

export async function repayDebt(
  type: 'loans' | 'cards' | 'lent' | 'borrowed',
  id: string,
  body: Record<string, unknown>,
  suppliedIdempotencyKey?: string
): Promise<{ success: boolean; record: unknown; repayment: unknown; duplicate: boolean }> {
  const idempotencyKey = suppliedIdempotencyKey || (
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `repayment_${id}_${Date.now()}`
  );
  const res = await fetch(`${API_BASE}/debt/${type}/${id}/repayment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify({ ...body, idempotencyKey })
  });
  if (!res.ok) throw new Error('Debt repayment failed');
  return res.json();
}
