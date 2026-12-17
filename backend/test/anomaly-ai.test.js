import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAnomaly } from '../src/anomaly.js';
import { generateAIResponse } from '../src/ai.js';
import { filterTransactionsForReport, parseIndianInstant, recalculateGoalProjections } from '../src/financial.js';

test('anomaly module evaluates amount, category, and time with explainable reasons', () => {
  const history = [
    { type: 'expense', amount: 100, category: 'Food', date: '2026-12-10T10:00:00Z' },
    { type: 'expense', amount: 120, category: 'Food', date: '2026-12-11T10:00:00Z' },
    { type: 'expense', amount: 110, category: 'Food', date: '2026-12-12T10:00:00Z' }
  ];
  const result = evaluateAnomaly({
    type: 'expense',
    amount: 1000,
    category: 'Food',
    date: '2026-12-16T02:00:00Z'
  }, history, 85);

  assert.equal(result.isAnomalous, true);
  assert.ok(result.riskScore >= 85);
  assert.match(result.reasons.join(' '), /historical median/i);
  assert.match(result.method, /not IsolationForest ML/i);
});

test('anomaly module does not fabricate ML claims or flag income', () => {
  const result = evaluateAnomaly({
    type: 'income',
    amount: 50000,
    category: 'Salary',
    date: '2026-12-16T10:00:00Z'
  }, [], 85);
  assert.equal(result.isAnomalous, false);
  assert.equal(result.riskScore, 0);
  assert.match(result.method, /statistical/i);
});

test('anomaly scores ordinary, unusually high, and extremely high expenses consistently', () => {
  const history = [
    { type: 'expense', amount: 100, category: 'Food' },
    { type: 'expense', amount: 110, category: 'Food' },
    { type: 'expense', amount: 120, category: 'Food' }
  ];

  const ordinary = evaluateAnomaly({ type: 'expense', amount: 115, category: 'Food', date: '2026-12-16T10:00:00Z' }, history, 85);
  const unusual = evaluateAnomaly({ type: 'expense', amount: 500, category: 'Food', date: '2026-12-16T10:00:00Z' }, history, 85);
  const extreme = evaluateAnomaly({ type: 'expense', amount: 75000, category: 'Other', date: '2026-12-16T10:00:00Z' }, history, 85);

  assert.equal(ordinary.riskLevel, 'Low');
  assert.notEqual(ordinary.riskLevel, 'Critical');
  assert.equal(unusual.riskLevel, 'Medium');
  assert.equal(unusual.riskScore, 65);
  assert.equal(extreme.riskLevel, 'Critical');
  assert.ok(extreme.riskScore >= 85);
});

test('AI assistant uses actual persisted totals and shows assumptions', () => {
  const db = {
    user: { monthlyIncome: 50000, totalBalance: 100000 },
    transactions: [
      { type: 'expense', amount: 20000, category: 'Rent' },
      { type: 'income', amount: 50000, category: 'Salary' }
    ],
    budgets: [{ id: 'b1', category: 'Food', planned: 5000, spent: 6000 }],
    bills: [{ id: 'bill1', name: 'Rent', amount: 12000, status: 'Upcoming', dueDate: '2026-12-20', category: 'Rent' }],
    goals: [{ id: 'g1', title: 'Laptop', targetAmount: 60000, currentAmount: 30000, deadline: '2027-12-01' }],
    anomalies: [{ id: 'a1', merchant: 'Test', amount: 500, riskScore: 40, riskLevel: 'Low', status: 'Resolved' }],
    healthScore: { score: 80 }
  };
  const reply = generateAIResponse('Can I afford a 10000 EMI?', db);

  assert.equal(reply.explanationType, 'deterministic');
  assert.equal(reply.dataSummary.monthlyIncome, 50000);
  assert.equal(reply.dataSummary.requestedEMI, 10000);
  assert.match(reply.answer, /not a loan approval/i);
});

test('AI assistant handles missing goals and budgets gracefully', () => {
  const db = {
    user: { monthlyIncome: 0, totalBalance: 0 },
    transactions: [],
    budgets: [],
    bills: [],
    goals: [],
    anomalies: [],
    healthScore: { score: 0 }
  };

  const spending = generateAIResponse('Where am I spending?', db);
  const goal = generateAIResponse('How is my laptop goal?', db);
  assert.match(spending.answer, /No budget or spending data/i);
  assert.match(goal.answer, /no financial goal data/i);
});

test('goal projections distinguish completed, on-track, and delayed goals', () => {
  const db = {
    budgets: [{ category: 'Food', planned: 5000, spent: 5000 }],
    goals: [
      { title: 'Completed', targetAmount: 1000, currentAmount: 1000, deadline: '2027-12-01' },
      { title: 'On Track', targetAmount: 12000, currentAmount: 6000, deadline: '2027-12-01' },
      { title: 'Delayed', targetAmount: 12000, currentAmount: 1000, deadline: '2026-11-01' }
    ]
  };

  recalculateGoalProjections(db);

  assert.equal(db.goals[0].status, 'Completed');
  assert.equal(db.goals[0].projectedDelayDays, 0);
  assert.equal(db.goals[1].status, 'On Track');
  assert.ok(db.goals[1].monthlyRequiredSaving > 0);
  assert.equal(db.goals[2].status, 'Delayed');
});

test('report period boundaries cover monthly, quarterly, and yearly ranges', () => {
  const transactions = [
    { date: '2026-08-31T23:59:59Z', amount: 1 },
    { date: '2026-09-01T00:00:00Z', amount: 2 },
    { date: '2026-09-30T23:59:59Z', amount: 3 },
    { date: '2026-10-01T00:00:00Z', amount: 4 },
    { date: '2027-01-01T00:00:00Z', amount: 5 }
  ];

  const monthly = filterTransactionsForReport(transactions, 'monthly', '2026-09-15');
  const quarterly = filterTransactionsForReport(transactions, 'quarterly', '2026-09-15');
  const yearly = filterTransactionsForReport(transactions, 'yearly', '2026-09-15');

  assert.equal(monthly.transactions.length, 2);
  assert.equal(quarterly.transactions.length, 2);
  assert.equal(yearly.transactions.length, 4);
});

test('India calendar report boundaries handle midnight and month rollover', () => {
  const transactions = [
    { date: '2026-08-31T18:29:59Z', amount: 1 },
    { date: '2026-08-31T18:30:00Z', amount: 2 },
    { date: '2026-09-30T18:29:59Z', amount: 3 },
    { date: '2026-09-30T18:30:00Z', amount: 4 }
  ];

  const september = filterTransactionsForReport(transactions, 'monthly', '2026-09-15');
  const q3 = filterTransactionsForReport(transactions, 'quarterly', '2026-09-15');

  assert.equal(september.transactions.length, 2);
  assert.equal(september.startDate, '2026-08-31T18:30:00.000Z');
  assert.equal(september.endDateExclusive, '2026-09-30T18:30:00.000Z');
  assert.equal(q3.startDate, '2026-06-30T18:30:00.000Z');
  assert.equal(q3.endDateExclusive, '2026-09-30T18:30:00.000Z');
});

test('timezone-less Indian transaction strings use Asia/Kolkata', () => {
  const dateOnly = parseIndianInstant('2026-09-15');
  const localTimestamp = parseIndianInstant('2026-09-15T00:30:00');
  const transactions = [
    { date: '2026-09-15', amount: 1 },
    { date: '2026-09-15T23:30:00', amount: 2 }
  ];

  assert.equal(dateOnly.toISOString(), '2026-09-14T18:30:00.000Z');
  assert.equal(localTimestamp.toISOString(), '2026-09-14T19:00:00.000Z');
  const september = filterTransactionsForReport(transactions, 'monthly', '2026-09-15');
  assert.equal(september.transactions.length, 2);
});
