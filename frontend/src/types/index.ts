export interface User {
  id: string;
  name: string;
  email: string;
  monthlyIncome: number;
  totalBalance: number;
  savingsRate: number;
  currency: string;
}

export interface HealthScoreBreakdown {
  spending: number;
  savings: number;
  debt: number;
  emergency: number;
  goals: number;
}

export interface HealthScore {
  score: number;
  grade: string;
  breakdown: HealthScoreBreakdown;
  positives: string[];
  negatives: string[];
}

export interface Transaction {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  paymentMethod: string;
  description: string;
  isAnomalous?: boolean;
  riskScore?: number;
  riskLevel?: 'Critical' | 'High' | 'Medium' | 'Low';
  billId?: string;
}

export interface Budget {
  id: string;
  category: string;
  planned: number;
  spent: number;
  icon?: string;
  color?: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  status: 'Upcoming' | 'Paid' | 'Overdue';
  category: string;
  autoPay?: boolean;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  category: string;
  icon?: string;
  projectedDelayDays?: number;
  delayReason?: string | null;
  status?: 'On Track' | 'Delayed' | 'Completed';
  monthlyRequiredSaving?: number;
}

export interface AnomalyAlert {
  id: string;
  transactionId: string;
  merchant: string;
  amount: number;
  riskScore: number;
  riskLevel: 'Critical' | 'High' | 'Medium' | 'Low';
  flaggedAt: string;
  reason: string;
  recommendedAction: string;
  status: 'Action Required' | 'Under Review' | 'Resolved';
}

export interface NotificationItem {
  id: string;
  type: 'warning' | 'critical' | 'info' | 'success';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

export interface AIMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  dataSummary?: Record<string, string | number | boolean | null | undefined>;
}

export interface DashboardData {
  balance: number;
  monthlyIncome: number;
  expenses: number;
  income: number;
  netSavings: number;
  savingsRate: number;
  goalSavings: number;
  netWorth: number;
  upcomingBills: Bill[];
  dueThisWeek: number;
  activeAnomalies: number;
  categoryBreakdown: Array<{ category: string; amount: number }>;
  monthlyData: Array<{ month: string; Income: number; Expense: number }>;
  savingsTrend: Array<{ month: string; savings: number }>;
  debtPosition: DebtSummary;
}

export interface DebtSummary {
  totalOutstandingLoans: number;
  totalCreditCardDues: number;
  totalMoneyBorrowed: number;
  totalReceivables: number;
  totalLiabilities: number;
  netDebtPosition: number;
}

export interface RepaymentHistoryItem {
  id: string;
  amount: number;
  principalAmount: number;
  interestAmount: number;
  date: string;
  idempotencyKey?: string;
}

export interface Loan {
  id: string;
  name: string;
  lender: string;
  originalAmount: number;
  currentOutstandingAmount: number;
  interestRate?: number;
  emiAmount?: number;
  nextPaymentDate?: string;
  repaymentHistory: RepaymentHistoryItem[];
}

export interface CreditCard {
  id: string;
  name: string;
  outstandingBalance: number;
  creditLimit?: number;
  paymentDueDate: string;
  repaymentHistory: RepaymentHistoryItem[];
}

export interface MoneyLent {
  id: string;
  borrowerName: string;
  amountLent: number;
  lentDate: string;
  expectedRepaymentDate?: string;
  amountReceived: number;
  remainingReceivable: number;
  repaymentHistory: RepaymentHistoryItem[];
}

export interface MoneyBorrowed {
  id: string;
  lender: string;
  amountBorrowed: number;
  outstandingAmount: number;
  expectedRepaymentDate?: string;
  repaymentHistory: RepaymentHistoryItem[];
}

export interface DebtData {
  loans: Loan[];
  cards: CreditCard[];
  moneyLent: MoneyLent[];
  moneyBorrowed: MoneyBorrowed[];
  summary: DebtSummary;
}

export type ReportPeriod = 'monthly' | 'quarterly' | 'yearly';

export interface ReportData {
  period: ReportPeriod;
  startDate: string;
  endDateExclusive: string;
  transactions: Transaction[];
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  budgets: Budget[];
  goals: FinancialGoal[];
}
