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
  dataSummary?: Record<string, any>;
}
