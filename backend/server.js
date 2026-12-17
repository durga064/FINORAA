import express from 'express';
import cors from 'cors';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createDatabaseStore, DatabaseError } from './src/database.js';
import { evaluateAnomaly } from './src/anomaly.js';
import { generateAIResponse } from './src/ai.js';
import {
  calculateDashboard,
  reconcileBudgets,
  recalculateGoalProjections,
  filterTransactionsForReport,
  calculateDebtPosition,
  sumMoney,
  toMinorUnit,
  toMajorUnit
} from './src/financial.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_FILE = path.join(__dirname, 'data', 'seed.json');
const RUNTIME_FILE = path.join(__dirname, 'data', 'db.json');
const store = createDatabaseStore({ seedFile: SEED_FILE, runtimeFile: RUNTIME_FILE });

const app = express();
const configuredOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5180,http://127.0.0.1:5180')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));
app.use(express.json({ limit: '100kb' }));

class ApiError extends Error {
  constructor(status, message, code = 'BAD_REQUEST', details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isFinitePositiveAmount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function requireString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${field} is required`, 'VALIDATION_ERROR', { field });
  }
  return value.trim();
}

function requireAmount(value, field = 'amount') {
  if (!isFinitePositiveAmount(value)) {
    throw new ApiError(400, `${field} must be a positive finite number`, 'VALIDATION_ERROR', { field });
  }
  return toMajorUnit(toMinorUnit(value));
}

function requireNonNegativeAmount(value, field) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ApiError(400, `${field} must be a non-negative finite number`, 'VALIDATION_ERROR', { field });
  }
  return toMajorUnit(toMinorUnit(value));
}

function requireDate(value, field = 'date') {
  if (typeof value !== 'string' || !value.trim() || Number.isNaN(new Date(value).getTime())) {
    throw new ApiError(400, `${field} must be a valid date`, 'VALIDATION_ERROR', { field });
  }
  return value;
}

function requireJsonBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new ApiError(400, 'Request body must be a JSON object', 'VALIDATION_ERROR');
  }
  if (Object.keys(req.body).length === 0) {
    throw new ApiError(400, 'Request body must contain at least one field', 'VALIDATION_ERROR');
  }
  return req.body;
}

const TRANSACTION_TYPES = new Set(['income', 'expense']);
const TRANSACTION_CATEGORIES = new Set([
  'Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare',
  'Education', 'Rent', 'Travel', 'Salary', 'Freelance', 'Subscription', 'Other'
]);

function requireTransaction(body, { requireMerchant = true } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object', 'VALIDATION_ERROR');
  }
  if (requireMerchant) requireString(body.merchant, 'merchant');
  if (!TRANSACTION_TYPES.has(body.type)) {
    throw new ApiError(400, 'type must be "income" or "expense"', 'VALIDATION_ERROR', { field: 'type' });
  }
  if (!TRANSACTION_CATEGORIES.has(body.category)) {
    throw new ApiError(400, 'category is not valid', 'VALIDATION_ERROR', { field: 'category' });
  }
  requireAmount(body.amount);
  if (body.date) requireDate(body.date);
  return body;
}

function withDerivedData(db) {
  if (!Array.isArray(db.goalContributions)) db.goalContributions = [];
  if (!Array.isArray(db.debtLoans)) db.debtLoans = [];
  if (!Array.isArray(db.debtCreditCards)) db.debtCreditCards = [];
  if (!Array.isArray(db.debtReceivables)) db.debtReceivables = [];
  if (!Array.isArray(db.debtBorrowed)) db.debtBorrowed = [];
  if (!db.settings || typeof db.settings !== 'object') db.settings = { anomalySensitivity: 85 };
  reconcileBudgets(db);
  recalculateGoalProjections(db);
  return db;
}

function persist(db) {
  withDerivedData(db);
  return store.write(db);
}

function readDb() {
  return withDerivedData(store.read());
}

function uniqueId(prefix) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

function addTransaction(db, body, options = {}) {
  requireTransaction(body);
  const idempotencyKey = body.idempotencyKey || options.idempotencyKey;
  if (idempotencyKey) {
    const existing = db.transactions.find(transaction => transaction.idempotencyKey === idempotencyKey);
    if (existing) return { transaction: existing, duplicate: true };
  }

  const transaction = {
    id: options.id || uniqueId('tx'),
    date: body.date || new Date().toISOString(),
    merchant: body.merchant.trim(),
    amount: requireAmount(body.amount),
    type: body.type,
    category: body.category,
    paymentMethod: typeof body.paymentMethod === 'string' && body.paymentMethod.trim()
      ? body.paymentMethod.trim()
      : 'Unknown',
    description: typeof body.description === 'string' ? body.description.trim() : '',
    isAnomalous: false,
    recognizedStatus: 'Unknown'
  };
  if (idempotencyKey) transaction.idempotencyKey = idempotencyKey;
  if (body.billId) transaction.billId = body.billId;

  const result = evaluateAnomaly(
    transaction,
    db.transactions,
    db.settings?.anomalySensitivity || 85
  );
  transaction.isAnomalous = result.isAnomalous;
  transaction.riskScore = result.riskScore;
  transaction.riskLevel = result.riskLevel;

  if (result.isAnomalous) {
    db.anomalies.unshift({
      id: uniqueId('anom'),
      transactionId: transaction.id,
      merchant: transaction.merchant,
      amount: transaction.amount,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
      flaggedAt: new Date().toISOString(),
      reason: result.reasons.join(' '),
      recommendedAction: 'Review the transaction and mark it as recognized or resolved if legitimate.',
      status: 'Action Required',
      detectionMethod: result.method
    });
  }

  db.transactions.unshift(transaction);
  if (transaction.type === 'income') {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) + toMinorUnit(transaction.amount));
  } else {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - toMinorUnit(transaction.amount));
  }
  persist(db);
  return { transaction, duplicate: false };
}

app.get('/api/user', (_req, res) => res.json(readDb().user));
app.patch('/api/user', (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new ApiError(400, 'Request body must be a JSON object', 'VALIDATION_ERROR');
  }
  if (Object.keys(req.body).length === 0) {
    throw new ApiError(400, 'At least one editable profile field is required', 'VALIDATION_ERROR');
  }
  for (const field of ['totalBalance', 'savingsRate']) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      throw new ApiError(400, `${field} is derived from backend financial data and cannot be set directly`, 'VALIDATION_ERROR', { field });
    }
  }
  const db = readDb();
  const allowed = ['name', 'email', 'monthlyIncome'];
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(req.body, key)) {
      if (['monthlyIncome', 'totalBalance', 'savingsRate'].includes(key)) {
        const value = Number(req.body[key]);
        if (!Number.isFinite(value) || value < 0) {
          throw new ApiError(400, `${key} must be a non-negative finite number`, 'VALIDATION_ERROR', { field: key });
        }
        db.user[key] = key === 'savingsRate' ? value : toMajorUnit(toMinorUnit(value));
      } else {
        db.user[key] = requireString(req.body[key], key);
      }
    }
  }
  persist(db);
  res.json(db.user);
});

app.get('/api/health-score', (_req, res) => res.json(readDb().healthScore));
app.get('/api/dashboard', (_req, res) => res.json(calculateDashboard(readDb())));

app.get('/api/reports/:period', (req, res) => {
  const period = req.params.period;
  if (!['monthly', 'quarterly', 'yearly'].includes(period)) {
    throw new ApiError(400, 'period must be monthly, quarterly, or yearly', 'VALIDATION_ERROR', { field: 'period' });
  }
  if (req.query.date) {
    const reference = new Date(req.query.date);
    if (Number.isNaN(reference.getTime())) {
      throw new ApiError(400, 'date must be a valid ISO date', 'VALIDATION_ERROR', { field: 'date' });
    }
  }
  const db = readDb();
  const report = filterTransactionsForReport(db.transactions, period, req.query.date);
  const incomeCents = report.transactions
    .filter(transaction => transaction.type === 'income')
    .reduce((sum, transaction) => sum + toMinorUnit(transaction.amount), 0);
  const expenseCents = report.transactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + toMinorUnit(transaction.amount), 0);

  res.json({
    period,
    startDate: report.startDate,
    endDateExclusive: report.endDateExclusive,
    transactions: report.transactions,
    totalIncome: toMajorUnit(incomeCents),
    totalExpense: toMajorUnit(expenseCents),
    netSavings: toMajorUnit(incomeCents - expenseCents),
    budgets: db.budgets,
    goals: db.goals
  });
});

app.get('/api/transactions', (_req, res) => res.json(readDb().transactions));
app.post('/api/transactions', (req, res) => {
  const db = readDb();
  const result = addTransaction(db, req.body, { idempotencyKey: req.get('Idempotency-Key') });
  res.status(result.duplicate ? 200 : 201).json(result.transaction);
});

app.put('/api/transactions/:id', (req, res) => {
  const db = readDb();
  requireTransaction(req.body);
  const index = db.transactions.findIndex(transaction => transaction.id === req.params.id);
  if (index === -1) throw new ApiError(404, 'Transaction not found', 'NOT_FOUND');

  const existing = db.transactions[index];
  if (existing.billId) {
    throw new ApiError(409, 'Bill payment transactions cannot be edited directly', 'CONFLICT');
  }

  if (existing.type === 'income') {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - toMinorUnit(existing.amount));
  } else {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) + toMinorUnit(existing.amount));
  }

  db.transactions[index] = {
    ...existing,
    date: req.body.date ? requireDate(req.body.date) : existing.date,
    merchant: req.body.merchant.trim(),
    amount: requireAmount(req.body.amount),
    type: req.body.type,
    category: req.body.category,
    paymentMethod: typeof req.body.paymentMethod === 'string' && req.body.paymentMethod.trim()
      ? req.body.paymentMethod.trim()
      : existing.paymentMethod,
    description: typeof req.body.description === 'string' ? req.body.description.trim() : existing.description
  };

  const result = evaluateAnomaly(
    db.transactions[index],
    db.transactions.filter(transaction => transaction.id !== existing.id),
    db.settings?.anomalySensitivity || 85
  );
  db.transactions[index].isAnomalous = result.isAnomalous;
  db.transactions[index].riskScore = result.riskScore;
  db.transactions[index].riskLevel = result.riskLevel;

  db.anomalies = db.anomalies.filter(alert => alert.transactionId !== existing.id);
  if (result.isAnomalous) {
    db.anomalies.unshift({
      id: uniqueId('anom'),
      transactionId: existing.id,
      merchant: db.transactions[index].merchant,
      amount: db.transactions[index].amount,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
      flaggedAt: new Date().toISOString(),
      reason: result.reasons.join(' '),
      recommendedAction: 'Review the transaction and mark it as recognized or resolved if legitimate.',
      status: 'Action Required',
      detectionMethod: result.method
    });
  }

  if (db.transactions[index].type === 'income') {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) + toMinorUnit(db.transactions[index].amount));
  } else {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - toMinorUnit(db.transactions[index].amount));
  }
  persist(db);
  res.json(db.transactions[index]);
});

app.delete('/api/transactions/:id', (req, res) => {
  const db = readDb();
  const transaction = db.transactions.find(item => item.id === req.params.id);
  if (!transaction) throw new ApiError(404, 'Transaction not found', 'NOT_FOUND');
  if (transaction.billId) {
    throw new ApiError(409, 'Bill payment transactions cannot be deleted directly', 'CONFLICT');
  }

  if (transaction.type === 'income') {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - toMinorUnit(transaction.amount));
  } else {
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) + toMinorUnit(transaction.amount));
  }
  db.transactions = db.transactions.filter(item => item.id !== req.params.id);
  db.anomalies = db.anomalies.filter(alert => alert.transactionId !== req.params.id);
  persist(db);
  res.json({ success: true, id: req.params.id });
});

app.get('/api/budgets', (_req, res) => res.json(readDb().budgets));
app.post('/api/budgets', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  requireString(req.body.category, 'category');
  const planned = requireAmount(req.body.planned, 'planned');
  if (db.budgets.some(budget => budget.category.toLowerCase() === req.body.category.trim().toLowerCase())) {
    throw new ApiError(409, 'A budget for this category already exists', 'CONFLICT');
  }
  const budget = {
    id: uniqueId('b'),
    category: req.body.category.trim(),
    planned,
    spent: 0,
    icon: typeof req.body.icon === 'string' ? req.body.icon : undefined,
    color: typeof req.body.color === 'string' ? req.body.color : undefined
  };
  db.budgets.push(budget);
  persist(db);
  res.status(201).json(budget);
});

app.post('/api/budgets/auto-suggest', (req, res) => {
  requireJsonBody(req);
  const income = requireAmount(req.body.monthlyIncome, 'monthlyIncome');
  res.json([
    { category: 'Rent & Utilities', planned: toMajorUnit(toMinorUnit(income) * 0.30), icon: 'Home', color: 'sky' },
    { category: 'Food & Dining', planned: toMajorUnit(toMinorUnit(income) * 0.15), icon: 'Utensils', color: 'amber' },
    { category: 'Emergency & Savings', planned: toMajorUnit(toMinorUnit(income) * 0.20), icon: 'ShieldCheck', color: 'emerald' },
    { category: 'Shopping & Leisure', planned: toMajorUnit(toMinorUnit(income) * 0.15), icon: 'ShoppingBag', color: 'indigo' },
    { category: 'Transport', planned: toMajorUnit(toMinorUnit(income) * 0.10), icon: 'Car', color: 'emerald' },
    { category: 'Entertainment', planned: toMajorUnit(toMinorUnit(income) * 0.10), icon: 'Film', color: 'purple' }
  ]);
});

app.get('/api/bills', (_req, res) => res.json(readDb().bills));
app.post('/api/bills', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const name = requireString(req.body.name, 'name');
  const amount = requireAmount(req.body.amount);
  const dueDate = requireDate(req.body.dueDate, 'dueDate');
  const category = typeof req.body.category === 'string' && req.body.category.trim()
    ? req.body.category.trim()
    : 'Bills';
  const bill = {
    id: uniqueId('bill'),
    name,
    amount,
    dueDate,
    status: 'Upcoming',
    category,
    autoPay: Boolean(req.body.autoPay)
  };
  db.bills.push(bill);
  persist(db);
  res.status(201).json(bill);
});

app.post('/api/bills/:id/pay', (req, res) => {
  const db = readDb();
  const bill = db.bills.find(item => item.id === req.params.id);
  if (!bill) throw new ApiError(404, 'Bill not found', 'NOT_FOUND');

  if (bill.status === 'Paid') {
    const existing = db.transactions.find(transaction => transaction.billId === bill.id);
    return res.json({ success: true, bill, transaction: existing || null, duplicate: true });
  }

  const paymentIdempotencyKey = `bill-payment:${bill.id}`;
  const billCategoryMap = {
    EMI: 'Bills',
    Utilities: 'Bills',
    Insurance: 'Bills',
    Bills: 'Bills',
    Rent: 'Rent',
    Subscription: 'Subscription',
    Other: 'Other'
  };
  const transactionCategory = billCategoryMap[bill.category] || 'Bills';
  const result = addTransaction(db, {
    merchant: bill.name,
    amount: bill.amount,
    type: 'expense',
    category: transactionCategory,
    paymentMethod: 'Auto-Debit',
    description: `Bill Payment: ${bill.name}`,
    date: new Date().toISOString(),
    billId: bill.id
  }, { idempotencyKey: paymentIdempotencyKey });

  bill.status = 'Paid';
  persist(db);
  res.json({ success: true, bill, transaction: result.transaction, duplicate: false });
});

app.get('/api/goals', (_req, res) => res.json(readDb().goals));
app.post('/api/goals', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const title = requireString(req.body.title, 'title');
  const targetAmount = requireAmount(req.body.targetAmount, 'targetAmount');
  const currentAmount = req.body.currentAmount == null ? 0 : Number(req.body.currentAmount);
  if (!Number.isFinite(currentAmount) || currentAmount < 0) {
    throw new ApiError(400, 'currentAmount must be a non-negative finite number', 'VALIDATION_ERROR', { field: 'currentAmount' });
  }
  if (currentAmount > targetAmount) throw new ApiError(400, 'currentAmount cannot exceed targetAmount', 'VALIDATION_ERROR');
  const goal = {
    id: uniqueId('g'),
    title,
    targetAmount,
    currentAmount,
    deadline: requireDate(req.body.deadline, 'deadline'),
    category: typeof req.body.category === 'string' && req.body.category.trim() ? req.body.category.trim() : 'Other',
    icon: typeof req.body.icon === 'string' ? req.body.icon : undefined,
    projectedDelayDays: 0,
    delayReason: null
  };
  db.goals.push(goal);
  persist(db);
  res.status(201).json(goal);
});

app.post('/api/goals/:id/contribute', (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new ApiError(400, 'Request body must be a JSON object', 'VALIDATION_ERROR');
  }
  const db = readDb();
  const goal = db.goals.find(item => item.id === req.params.id);
  if (!goal) throw new ApiError(404, 'Goal not found', 'NOT_FOUND');
  const amount = requireAmount(req.body.amount, 'amount');
  const idempotencyKey = req.body.idempotencyKey || req.get('Idempotency-Key');
  if (idempotencyKey) {
    const existing = db.goalContributions.find(contribution =>
      contribution.idempotencyKey === idempotencyKey);
    if (existing) {
      if (existing.goalId !== goal.id || toMinorUnit(existing.amount) !== toMinorUnit(amount)) {
        throw new ApiError(
          409,
          'Idempotency key was already used for a different contribution',
          'IDEMPOTENCY_CONFLICT',
          { idempotencyKey }
        );
      }
      return res.json({ ...goal, contribution: existing, duplicate: true });
    }
  }
  const remainingCents = toMinorUnit(goal.targetAmount) - toMinorUnit(goal.currentAmount);
  if (toMinorUnit(amount) > remainingCents) {
    throw new ApiError(400, 'Contribution exceeds the remaining goal amount', 'VALIDATION_ERROR');
  }
  const contributionCents = toMinorUnit(amount);
  if (toMinorUnit(db.user.totalBalance) < contributionCents) {
    throw new ApiError(400, 'Contribution exceeds the available liquid balance', 'VALIDATION_ERROR');
  }
  db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - contributionCents);
  goal.currentAmount = toMajorUnit(toMinorUnit(goal.currentAmount) + toMinorUnit(amount));
  const contribution = {
    id: uniqueId('goal_contribution'),
    goalId: goal.id,
    amount,
    contributedAt: new Date().toISOString(),
    ...(idempotencyKey ? { idempotencyKey } : {})
  };
  db.goalContributions.unshift(contribution);
  persist(db);
  res.json({ ...goal, contribution, duplicate: false });
});

app.get('/api/anomalies', (_req, res) => res.json(readDb().anomalies));
app.post('/api/anomalies/:id/resolve', (req, res) => {
  const db = readDb();
  const anomaly = db.anomalies.find(item => item.id === req.params.id);
  if (!anomaly) throw new ApiError(404, 'Anomaly not found', 'NOT_FOUND');
  anomaly.status = 'Resolved';
  anomaly.resolvedAt = new Date().toISOString();
  anomaly.recognizedStatus = 'Safe';
  const transaction = db.transactions.find(item => item.id === anomaly.transactionId);
  if (transaction) {
    transaction.recognizedStatus = 'Safe';
    transaction.isAnomalous = false;
  }
  persist(db);
  res.json({ success: true, anomaly, transaction });
});

function requireOptionalDate(value, field) {
  if (value === undefined || value === null || value === '') return undefined;
  return requireDate(value, field);
}

function findDebtRecord(db, type, id) {
  const collections = {
    loans: 'debtLoans',
    cards: 'debtCreditCards',
    lent: 'debtReceivables',
    borrowed: 'debtBorrowed'
  };
  const collection = db[collections[type]];
  if (!collection) throw new ApiError(400, 'Invalid debt type', 'VALIDATION_ERROR');
  return { collection, record: collection.find(item => item.id === id) };
}

function findDebtRepayment(db, idempotencyKey) {
  if (!idempotencyKey) return null;
  const collections = [db.debtLoans, db.debtCreditCards, db.debtReceivables, db.debtBorrowed];
  for (const collection of collections) {
    for (const record of collection) {
      const repayment = (record.repaymentHistory || []).find(item => item.idempotencyKey === idempotencyKey);
      if (repayment) return { record, repayment };
    }
  }
  return null;
}

app.get('/api/debt', (_req, res) => {
  const db = readDb();
  res.json({
    loans: db.debtLoans,
    cards: db.debtCreditCards,
    moneyLent: db.debtReceivables,
    moneyBorrowed: db.debtBorrowed,
    summary: calculateDebtPosition(db)
  });
});

app.post('/api/debt/loans', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const name = requireString(req.body.name, 'name');
  const lender = requireString(req.body.lender, 'lender');
  const originalAmount = requireAmount(req.body.originalAmount, 'originalAmount');
  const currentOutstandingAmount = req.body.currentOutstandingAmount == null
    ? originalAmount
    : requireNonNegativeAmount(req.body.currentOutstandingAmount, 'currentOutstandingAmount');
  if (toMinorUnit(currentOutstandingAmount) > toMinorUnit(originalAmount)) {
    throw new ApiError(400, 'Current outstanding amount cannot exceed original loan amount', 'VALIDATION_ERROR');
  }
  const interestRate = req.body.interestRate == null ? undefined : Number(req.body.interestRate);
  if (interestRate !== undefined && (!Number.isFinite(interestRate) || interestRate < 0)) {
    throw new ApiError(400, 'Interest rate must be a non-negative finite number', 'VALIDATION_ERROR');
  }
  const record = {
    id: uniqueId('loan'),
    name,
    lender,
    originalAmount,
    currentOutstandingAmount,
    interestRate,
    emiAmount: req.body.emiAmount == null ? undefined : requireAmount(req.body.emiAmount, 'emiAmount'),
    nextPaymentDate: requireOptionalDate(req.body.nextPaymentDate, 'nextPaymentDate'),
    repaymentHistory: []
  };
  db.debtLoans.push(record);
  persist(db);
  res.status(201).json(record);
});

app.put('/api/debt/loans/:id', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const record = db.debtLoans.find(item => item.id === req.params.id);
  if (!record) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  if (req.body.name !== undefined) record.name = requireString(req.body.name, 'name');
  if (req.body.lender !== undefined) record.lender = requireString(req.body.lender, 'lender');
  if (req.body.originalAmount !== undefined) record.originalAmount = requireAmount(req.body.originalAmount, 'originalAmount');
  if (req.body.currentOutstandingAmount !== undefined) record.currentOutstandingAmount = requireNonNegativeAmount(req.body.currentOutstandingAmount, 'currentOutstandingAmount');
  if (toMinorUnit(record.currentOutstandingAmount) > toMinorUnit(record.originalAmount)) {
    throw new ApiError(400, 'Current outstanding amount cannot exceed original loan amount', 'VALIDATION_ERROR');
  }
  if (req.body.interestRate !== undefined) {
    const value = Number(req.body.interestRate);
    if (!Number.isFinite(value) || value < 0) throw new ApiError(400, 'Invalid interest rate', 'VALIDATION_ERROR');
    record.interestRate = value;
  }
  if (req.body.emiAmount !== undefined) record.emiAmount = req.body.emiAmount == null ? undefined : requireAmount(req.body.emiAmount, 'emiAmount');
  if (req.body.nextPaymentDate !== undefined) record.nextPaymentDate = requireOptionalDate(req.body.nextPaymentDate, 'nextPaymentDate');
  persist(db);
  res.json(record);
});

app.delete('/api/debt/loans/:id', (req, res) => {
  const db = readDb();
  const index = db.debtLoans.findIndex(item => item.id === req.params.id);
  if (index === -1) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  db.debtLoans.splice(index, 1);
  persist(db);
  res.json({ success: true, id: req.params.id });
});

app.post('/api/debt/cards', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const record = {
    id: uniqueId('card'),
    name: requireString(req.body.name, 'name'),
    outstandingBalance: requireNonNegativeAmount(req.body.outstandingBalance, 'outstandingBalance'),
    creditLimit: req.body.creditLimit == null ? undefined : requireAmount(req.body.creditLimit, 'creditLimit'),
    paymentDueDate: requireDate(req.body.paymentDueDate, 'paymentDueDate'),
    repaymentHistory: []
  };
  if (record.creditLimit !== undefined && toMinorUnit(record.outstandingBalance) > toMinorUnit(record.creditLimit)) {
    throw new ApiError(400, 'Outstanding balance cannot exceed credit limit', 'VALIDATION_ERROR');
  }
  db.debtCreditCards.push(record);
  persist(db);
  res.status(201).json(record);
});

app.put('/api/debt/cards/:id', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const record = db.debtCreditCards.find(item => item.id === req.params.id);
  if (!record) throw new ApiError(404, 'Credit card not found', 'NOT_FOUND');
  if (req.body.name !== undefined) record.name = requireString(req.body.name, 'name');
  if (req.body.outstandingBalance !== undefined) record.outstandingBalance = requireNonNegativeAmount(req.body.outstandingBalance, 'outstandingBalance');
  if (req.body.creditLimit !== undefined) record.creditLimit = req.body.creditLimit == null ? undefined : requireAmount(req.body.creditLimit, 'creditLimit');
  if (req.body.paymentDueDate !== undefined) record.paymentDueDate = requireDate(req.body.paymentDueDate, 'paymentDueDate');
  if (record.creditLimit !== undefined && toMinorUnit(record.outstandingBalance) > toMinorUnit(record.creditLimit)) {
    throw new ApiError(400, 'Outstanding balance cannot exceed credit limit', 'VALIDATION_ERROR');
  }
  persist(db);
  res.json(record);
});

app.delete('/api/debt/cards/:id', (req, res) => {
  const db = readDb();
  const index = db.debtCreditCards.findIndex(item => item.id === req.params.id);
  if (index === -1) throw new ApiError(404, 'Credit card not found', 'NOT_FOUND');
  db.debtCreditCards.splice(index, 1);
  persist(db);
  res.json({ success: true, id: req.params.id });
});

app.post('/api/debt/lent', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const amountLent = requireAmount(req.body.amountLent, 'amountLent');
  const amountReceived = req.body.amountReceived == null ? 0 : requireNonNegativeAmount(req.body.amountReceived, 'amountReceived');
  if (toMinorUnit(amountReceived) > toMinorUnit(amountLent)) throw new ApiError(400, 'Amount received cannot exceed amount lent', 'VALIDATION_ERROR');
  const record = {
    id: uniqueId('lent'),
    borrowerName: requireString(req.body.borrowerName, 'borrowerName'),
    amountLent,
    lentDate: requireDate(req.body.lentDate, 'lentDate'),
    expectedRepaymentDate: requireOptionalDate(req.body.expectedRepaymentDate, 'expectedRepaymentDate'),
    amountReceived,
    remainingReceivable: toMajorUnit(toMinorUnit(amountLent) - toMinorUnit(amountReceived)),
    repaymentHistory: []
  };
  db.debtReceivables.push(record);
  persist(db);
  res.status(201).json(record);
});

app.put('/api/debt/lent/:id', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const record = db.debtReceivables.find(item => item.id === req.params.id);
  if (!record) throw new ApiError(404, 'Money lent record not found', 'NOT_FOUND');
  if (req.body.borrowerName !== undefined) record.borrowerName = requireString(req.body.borrowerName, 'borrowerName');
  if (req.body.amountLent !== undefined) record.amountLent = requireAmount(req.body.amountLent, 'amountLent');
  if (req.body.lentDate !== undefined) record.lentDate = requireDate(req.body.lentDate, 'lentDate');
  if (req.body.expectedRepaymentDate !== undefined) record.expectedRepaymentDate = requireOptionalDate(req.body.expectedRepaymentDate, 'expectedRepaymentDate');
  if (req.body.amountReceived !== undefined) record.amountReceived = requireNonNegativeAmount(req.body.amountReceived, 'amountReceived');
  if (toMinorUnit(record.amountReceived) > toMinorUnit(record.amountLent)) throw new ApiError(400, 'Amount received cannot exceed amount lent', 'VALIDATION_ERROR');
  record.remainingReceivable = toMajorUnit(toMinorUnit(record.amountLent) - toMinorUnit(record.amountReceived));
  persist(db);
  res.json(record);
});

app.delete('/api/debt/lent/:id', (req, res) => {
  const db = readDb();
  const index = db.debtReceivables.findIndex(item => item.id === req.params.id);
  if (index === -1) throw new ApiError(404, 'Money lent record not found', 'NOT_FOUND');
  db.debtReceivables.splice(index, 1);
  persist(db);
  res.json({ success: true, id: req.params.id });
});

app.post('/api/debt/borrowed', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const amountBorrowed = requireAmount(req.body.amountBorrowed, 'amountBorrowed');
  const outstandingAmount = req.body.outstandingAmount == null ? amountBorrowed : requireNonNegativeAmount(req.body.outstandingAmount, 'outstandingAmount');
  if (toMinorUnit(outstandingAmount) > toMinorUnit(amountBorrowed)) throw new ApiError(400, 'Outstanding amount cannot exceed amount borrowed', 'VALIDATION_ERROR');
  const record = {
    id: uniqueId('borrowed'),
    lender: requireString(req.body.lender, 'lender'),
    amountBorrowed,
    outstandingAmount,
    expectedRepaymentDate: requireOptionalDate(req.body.expectedRepaymentDate, 'expectedRepaymentDate'),
    repaymentHistory: []
  };
  db.debtBorrowed.push(record);
  persist(db);
  res.status(201).json(record);
});

app.put('/api/debt/borrowed/:id', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const record = db.debtBorrowed.find(item => item.id === req.params.id);
  if (!record) throw new ApiError(404, 'Money borrowed record not found', 'NOT_FOUND');
  if (req.body.lender !== undefined) record.lender = requireString(req.body.lender, 'lender');
  if (req.body.amountBorrowed !== undefined) record.amountBorrowed = requireAmount(req.body.amountBorrowed, 'amountBorrowed');
  if (req.body.outstandingAmount !== undefined) record.outstandingAmount = requireNonNegativeAmount(req.body.outstandingAmount, 'outstandingAmount');
  if (req.body.expectedRepaymentDate !== undefined) record.expectedRepaymentDate = requireOptionalDate(req.body.expectedRepaymentDate, 'expectedRepaymentDate');
  if (toMinorUnit(record.outstandingAmount) > toMinorUnit(record.amountBorrowed)) throw new ApiError(400, 'Outstanding amount cannot exceed amount borrowed', 'VALIDATION_ERROR');
  persist(db);
  res.json(record);
});

app.delete('/api/debt/borrowed/:id', (req, res) => {
  const db = readDb();
  const index = db.debtBorrowed.findIndex(item => item.id === req.params.id);
  if (index === -1) throw new ApiError(404, 'Money borrowed record not found', 'NOT_FOUND');
  db.debtBorrowed.splice(index, 1);
  persist(db);
  res.json({ success: true, id: req.params.id });
});

app.post('/api/debt/:type/:id/repayment', (req, res) => {
  requireJsonBody(req);
  const db = readDb();
  const { type, id } = req.params;
  const found = findDebtRecord(db, type, id);
  if (!found.record) throw new ApiError(404, 'Debt record not found', 'NOT_FOUND');

  const key = req.body.idempotencyKey || req.get('Idempotency-Key');
  if (key) {
    const duplicate = findDebtRepayment(db, key);
    if (duplicate) {
      if (duplicate.record.id !== id || toMinorUnit(duplicate.repayment.amount) !== toMinorUnit(req.body.amount)) {
        throw new ApiError(409, 'Idempotency key was used for a different repayment', 'IDEMPOTENCY_CONFLICT');
      }
      return res.json({ success: true, record: found.record, repayment: duplicate.repayment, duplicate: true });
    }
  }

  const amount = requireAmount(req.body.amount, 'amount');
  const repaymentDate = requireDate(req.body.date || new Date().toISOString(), 'date');
  const principalInput = req.body.principalAmount == null ? amount : requireNonNegativeAmount(req.body.principalAmount, 'principalAmount');
  const interestAmount = req.body.interestAmount == null ? 0 : requireNonNegativeAmount(req.body.interestAmount, 'interestAmount');
  if (toMinorUnit(principalInput) + toMinorUnit(interestAmount) !== toMinorUnit(amount)) {
    throw new ApiError(400, 'Principal plus interest must equal repayment amount', 'VALIDATION_ERROR');
  }

  const record = found.record;
  let principalCents;
  if (type === 'lent') {
    principalCents = toMinorUnit(amount);
    if (principalCents > toMinorUnit(record.remainingReceivable)) throw new ApiError(400, 'Repayment exceeds remaining receivable', 'VALIDATION_ERROR');
    record.amountReceived = toMajorUnit(toMinorUnit(record.amountReceived) + principalCents);
    record.remainingReceivable = toMajorUnit(toMinorUnit(record.remainingReceivable) - principalCents);
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) + principalCents);
  } else {
    const outstandingField = type === 'loans' ? 'currentOutstandingAmount' : type === 'cards' ? 'outstandingBalance' : 'outstandingAmount';
    principalCents = toMinorUnit(principalInput);
    if (principalCents > toMinorUnit(record[outstandingField])) throw new ApiError(400, 'Principal exceeds outstanding debt', 'VALIDATION_ERROR');
    record[outstandingField] = toMajorUnit(toMinorUnit(record[outstandingField]) - principalCents);
    db.user.totalBalance = toMajorUnit(toMinorUnit(db.user.totalBalance) - principalCents - toMinorUnit(interestAmount));
  }

  if (interestAmount > 0 && type !== 'lent') {
    db.transactions.unshift({
      id: uniqueId('tx'),
      date: repaymentDate,
      merchant: record.name || record.lender || record.cardName || 'Debt Interest',
      amount: interestAmount,
      type: 'expense',
      category: 'Bills',
      paymentMethod: typeof req.body.paymentMethod === 'string' ? req.body.paymentMethod : 'Unknown',
      description: `Interest expense for ${record.name || record.lender || record.cardName || 'debt repayment'}`,
      isAnomalous: false,
      debtRepaymentIdempotencyKey: key
    });
  }

  const repayment = {
    id: uniqueId('debt_repayment'),
    amount,
    principalAmount: type === 'lent' ? amount : principalInput,
    interestAmount: type === 'lent' ? 0 : interestAmount,
    date: repaymentDate,
    ...(key ? { idempotencyKey: key } : {})
  };
  record.repaymentHistory = Array.isArray(record.repaymentHistory) ? record.repaymentHistory : [];
  record.repaymentHistory.unshift(repayment);
  persist(db);
  res.json({ success: true, record, repayment, duplicate: false });
});

app.patch('/api/settings/anomaly-sensitivity', (req, res) => {
  requireJsonBody(req);
  const value = Number(req.body.value);
  if (!Number.isInteger(value) || value < 50 || value > 95) {
    throw new ApiError(400, 'Sensitivity must be an integer from 50 to 95', 'VALIDATION_ERROR');
  }
  const db = readDb();
  db.settings = { ...(db.settings || {}), anomalySensitivity: value };
  persist(db);
  res.json(db.settings);
});

app.post('/api/ai/chat', (req, res) => {
  requireJsonBody(req);
  const message = requireString(req.body.message, 'message');
  const db = readDb();
  res.json(generateAIResponse(message, db));
});

app.get('/api/notifications', (_req, res) => res.json(readDb().notifications));
app.post('/api/notifications/:id/read', (req, res) => {
  const db = readDb();
  const notif = db.notifications.find(item => item.id === req.params.id);
  if (!notif) throw new ApiError(404, 'Notification not found', 'NOT_FOUND');
  notif.read = true;
  persist(db);
  res.json({ success: true, notif });
});

app.post('/api/demo/reset', (_req, res) => {
  const db = store.reset();
  res.json({ success: true, message: 'Demo data reset successfully.', dataSource: 'immutable seed' });
});

app.use((req, res) => res.status(404).json({
  error: { code: 'NOT_FOUND', message: 'API route not found', path: req.originalUrl }
}));

app.use((error, req, res, _next) => {
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {})
      }
    });
  }

  if (error instanceof DatabaseError) {
    return res.status(error.code === 'SEED_MISSING' || error.code === 'INVALID_SEED' ? 503 : 500).json({
      error: {
        code: error.code,
        message: error.code === 'DATABASE_READ_FAILED' || error.code === 'DATABASE_WRITE_FAILED'
          ? 'The database is temporarily unavailable'
          : error.message
      }
    });
  }

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'MALFORMED_JSON', message: 'Request body contains malformed JSON' } });
  }
  if (error?.message === 'Origin is not allowed') {
    return res.status(403).json({ error: { code: 'CORS_FORBIDDEN', message: 'Origin is not allowed' } });
  }

  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' } });
  }

  console.error('Unhandled API error:', error);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : 'An unexpected error occurred'
    }
  });
});

const initialization = store.initialize();
if (initialization.initialized) {
  console.log(`Database initialized from seed (${initialization.reason}).`);
}

export { app, store };

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  const PORT = Number(process.env.PORT) || 8000;
  app.listen(PORT, () => {
    console.log(`FINORAA backend running on http://localhost:${PORT}`);
  });
}
