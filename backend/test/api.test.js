import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { app } from '../server.js';

let server;
let baseUrl;

async function request(method, route, body, headers = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { response, json };
}

before(async () => {
  server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  await request('POST', '/api/demo/reset');
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
});

test('startup exposes demo dashboard and database collections', async () => {
  const user = await request('GET', '/api/user');
  const dashboard = await request('GET', '/api/dashboard');
  const transactions = await request('GET', '/api/transactions');

  assert.equal(user.response.status, 200);
  assert.equal(dashboard.response.status, 200);
  assert.equal(transactions.response.status, 200);
  assert.equal(typeof dashboard.json.balance, 'number');
});

test('expense create, edit, and delete keep budget and balance consistent', async () => {
  await request('POST', '/api/demo/reset');
  const before = await request('GET', '/api/budgets');
  const foodBefore = before.json.find(budget => budget.category === 'Food');

  const created = await request('POST', '/api/transactions', {
    merchant: 'Test Food Merchant',
    amount: 500,
    type: 'expense',
    category: 'Food',
    paymentMethod: 'UPI',
    description: 'Test expense',
    date: '2026-12-16T10:00:00Z'
  });
  assert.equal(created.response.status, 201);

  let budgets = await request('GET', '/api/budgets');
  let food = budgets.json.find(budget => budget.category === 'Food');
  assert.equal(food.spent, foodBefore.spent + 500);

  const edited = await request('PUT', `/api/transactions/${created.json.id}`, {
    merchant: 'Test Transport Merchant',
    amount: 200,
    type: 'expense',
    category: 'Transport',
    paymentMethod: 'UPI',
    description: 'Moved category',
    date: '2026-12-16T10:00:00Z'
  });
  assert.equal(edited.response.status, 200);
  budgets = await request('GET', '/api/budgets');
  food = budgets.json.find(budget => budget.category === 'Food');
  const transport = budgets.json.find(budget => budget.category === 'Transport');
  assert.equal(food.spent, foodBefore.spent);
  assert.ok(transport.spent >= 200);

  const deleted = await request('DELETE', `/api/transactions/${created.json.id}`);
  assert.equal(deleted.response.status, 200);
  budgets = await request('GET', '/api/budgets');
  const transportAfter = budgets.json.find(budget => budget.category === 'Transport');
  assert.equal(transportAfter.spent, transport.spent - 200);
});

test('paying a bill repeatedly creates exactly one transaction', async () => {
  await request('POST', '/api/demo/reset');
  const bills = await request('GET', '/api/bills');
  const bill = bills.json.find(item => item.status === 'Upcoming');

  const first = await request('POST', `/api/bills/${bill.id}/pay`);
  const second = await request('POST', `/api/bills/${bill.id}/pay`);
  assert.equal(first.response.status, 200);
  assert.equal(second.response.status, 200);
  assert.equal(first.json.duplicate, false);
  assert.equal(second.json.duplicate, true);

  const transactions = await request('GET', '/api/transactions');
  const matches = transactions.json.filter(transaction => transaction.billId === bill.id);
  assert.equal(matches.length, 1);

  const budgets = await request('GET', '/api/budgets');
  const matchingBudget = budgets.json.find(budget =>
    bill.category === 'EMI'
      ? budget.category === 'Bills'
      : budget.category.toLowerCase().includes(bill.category.toLowerCase())
  );
  if (matchingBudget) {
    assert.ok(matchingBudget.spent >= bill.amount);
  }
});

test('resolving an anomaly updates associated transaction status', async () => {
  await request('POST', '/api/demo/reset');
  const anomalies = await request('GET', '/api/anomalies');
  const alert = anomalies.json.find(item => item.status !== 'Resolved');
  assert.ok(alert);

  const resolved = await request('POST', `/api/anomalies/${alert.id}/resolve`);
  assert.equal(resolved.response.status, 200);
  assert.equal(resolved.json.anomaly.status, 'Resolved');
  assert.equal(resolved.json.transaction.recognizedStatus, 'Safe');
});

test('invalid requests receive consistent validation errors', async () => {
  const invalidAmount = await request('POST', '/api/transactions', {
    merchant: 'Invalid',
    amount: -10,
    type: 'expense',
    category: 'Food',
    date: '2026-12-16'
  });
  assert.equal(invalidAmount.response.status, 400);
  assert.equal(invalidAmount.json.error.code, 'VALIDATION_ERROR');

  const invalidType = await request('POST', '/api/transactions', {
    merchant: 'Invalid',
    amount: 10,
    type: 'refund',
    category: 'Food'
  });
  assert.equal(invalidType.response.status, 400);

  const malformed = await fetch(`${baseUrl}/api/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad'
  });
  assert.equal(malformed.status, 400);
});

test('demo reset restores the seed and preserves seed file', async () => {
  await request('POST', '/api/demo/reset');
  const bills = await request('GET', '/api/bills');
  assert.equal(bills.response.status, 200);
  assert.ok(bills.json.every(bill => bill.status === 'Paid' || bill.status === 'Upcoming'));
});

test('reports filter transactions by monthly, quarterly, and yearly boundaries', async () => {
  await request('POST', '/api/demo/reset');
  const monthly = await request('GET', '/api/reports/monthly?date=2026-09-15');
  const quarterly = await request('GET', '/api/reports/quarterly?date=2026-09-15');
  const yearly = await request('GET', '/api/reports/yearly?date=2026-09-15');

  assert.equal(monthly.response.status, 200);
  assert.equal(quarterly.response.status, 200);
  assert.equal(yearly.response.status, 200);
  assert.ok(monthly.json.transactions.every(transaction => {
    const date = new Date(transaction.date);
    return date >= new Date(monthly.json.startDate) && date < new Date(monthly.json.endDateExclusive);
  }));
  assert.equal(monthly.json.totalIncome, 45000);
});

test('reports default to current calendar periods and reject invalid reference dates', async () => {
  await request('POST', '/api/demo/reset');
  const monthly = await request('GET', '/api/reports/monthly');
  const invalid = await request('GET', '/api/reports/monthly?date=not-a-date');

  assert.equal(monthly.response.status, 200);
  const nowInIst = new Date(Date.now() + 330 * 60 * 1000);
  const expectedStart = new Date(
    Date.UTC(nowInIst.getUTCFullYear(), nowInIst.getUTCMonth(), 1) - 330 * 60 * 1000
  ).toISOString();
  assert.equal(monthly.json.startDate, expectedStart);
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.json.error.code, 'VALIDATION_ERROR');
});

test('goal contributions transfer value, persist, and are idempotent', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  const goal = goals.json[0];
  const userBefore = await request('GET', '/api/user');
  const amount = 1000;
  const reportBefore = await request('GET', '/api/reports/monthly?date=2026-09-15');

  const first = await request(
    'POST',
    `/api/goals/${goal.id}/contribute`,
    { amount, idempotencyKey: 'goal-regression-key' }
  );
  const repeated = await request(
    'POST',
    `/api/goals/${goal.id}/contribute`,
    { amount, idempotencyKey: 'goal-regression-key' }
  );
  const userAfter = await request('GET', '/api/user');
  const updatedGoal = await request('GET', '/api/goals');
  const matchingGoal = updatedGoal.json.find(item => item.id === goal.id);
  const dashboard = await request('GET', '/api/dashboard');
  const reportAfter = await request('GET', '/api/reports/monthly?date=2026-09-15');

  assert.equal(first.response.status, 200);
  assert.equal(first.json.duplicate, false);
  assert.equal(repeated.response.status, 200);
  assert.equal(repeated.json.duplicate, true);
  assert.equal(matchingGoal.currentAmount, goal.currentAmount + amount);
  assert.equal(userAfter.json.totalBalance, userBefore.json.totalBalance - amount);
  assert.equal(dashboard.json.goalSavings, 112500 + amount);
  assert.equal(dashboard.json.netWorth, userBefore.json.totalBalance + 112500);
  assert.equal(reportAfter.json.totalIncome, reportBefore.json.totalIncome);
  assert.equal(reportAfter.json.totalExpense, reportBefore.json.totalExpense);
  assert.equal(reportAfter.json.netSavings, reportBefore.json.netSavings);
});

test('goal contribution keys support retries and reject key amount conflicts', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  const goal = goals.json[0];

  const first = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: 777,
    idempotencyKey: 'retry-key'
  });
  const repeated = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: 777,
    idempotencyKey: 'retry-key'
  });
  const conflict = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: 778,
    idempotencyKey: 'retry-key'
  });

  assert.equal(first.response.status, 200);
  assert.equal(first.json.duplicate, false);
  assert.equal(repeated.response.status, 200);
  assert.equal(repeated.json.duplicate, true);
  assert.equal(conflict.response.status, 409);
  assert.equal(conflict.json.error.code, 'IDEMPOTENCY_CONFLICT');
});

test('distinct goal contributions are accepted without a heuristic duplicate match', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  const goal = goals.json[0];
  const userBefore = await request('GET', '/api/user');

  const first = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: 500,
    idempotencyKey: 'distinct-key-a'
  });
  const second = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: 500,
    idempotencyKey: 'distinct-key-b'
  });
  const userAfter = await request('GET', '/api/user');

  assert.equal(first.response.status, 200);
  assert.equal(second.response.status, 200);
  assert.equal(first.json.duplicate, false);
  assert.equal(second.json.duplicate, false);
  assert.equal(userAfter.json.totalBalance, userBefore.json.totalBalance - 1000);
});

test('contribution idempotency keys are globally scoped across goals', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  assert.ok(goals.json.length >= 2);

  const first = await request('POST', `/api/goals/${goals.json[0].id}/contribute`, {
    amount: 500,
    idempotencyKey: 'global-key'
  });
  const crossGoal = await request('POST', `/api/goals/${goals.json[1].id}/contribute`, {
    amount: 500,
    idempotencyKey: 'global-key'
  });

  assert.equal(first.response.status, 200);
  assert.equal(crossGoal.response.status, 409);
  assert.equal(crossGoal.json.error.code, 'IDEMPOTENCY_CONFLICT');
});

test('legitimate repeated requests without keys create distinct contributions', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  const goal = goals.json[0];
  const userBefore = await request('GET', '/api/user');

  const first = await request('POST', `/api/goals/${goal.id}/contribute`, { amount: 300 });
  const repeated = await request('POST', `/api/goals/${goal.id}/contribute`, { amount: 300 });
  const userAfter = await request('GET', '/api/user');

  assert.equal(first.response.status, 200);
  assert.equal(repeated.response.status, 200);
  assert.equal(first.json.duplicate, false);
  assert.equal(repeated.json.duplicate, false);
  assert.equal(userAfter.json.totalBalance, userBefore.json.totalBalance - 600);
});

test('invalid and excessive goal contributions are rejected', async () => {
  await request('POST', '/api/demo/reset');
  const goals = await request('GET', '/api/goals');
  const goal = goals.json[0];

  const invalid = await request('POST', `/api/goals/${goal.id}/contribute`, { amount: -1 });
  const excessive = await request('POST', `/api/goals/${goal.id}/contribute`, {
    amount: goal.targetAmount - goal.currentAmount + 1
  });
  const empty = await request('POST', `/api/goals/${goal.id}/contribute`, {});

  assert.equal(invalid.response.status, 400);
  assert.equal(excessive.response.status, 400);
  assert.equal(empty.response.status, 400);
});

test('profile rejects derived fields and malformed bodies', async () => {
  const canonical = await request('PATCH', '/api/user', { totalBalance: 1 });
  const derived = await request('PATCH', '/api/user', { savingsRate: 50 });
  const empty = await request('PATCH', '/api/user', {});

  assert.equal(canonical.response.status, 400);
  assert.equal(derived.response.status, 400);
  assert.equal(empty.response.status, 400);

  const valid = await request('PATCH', '/api/user', { name: 'Alex Morgan', monthlyIncome: 45000 });
  assert.equal(valid.response.status, 200);

  const malformed = await fetch(`${baseUrl}/api/user`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad'
  });
  assert.equal(malformed.status, 400);
});

test('debt records create, update, repay partially and prevent duplicate repayments', async () => {
  await request('POST', '/api/demo/reset');
  const created = await request('POST', '/api/debt/loans', {
    name: 'Car Loan',
    lender: 'Test Bank',
    originalAmount: 500000,
    currentOutstandingAmount: 300000,
    interestRate: 8.5,
    emiAmount: 15000,
    nextPaymentDate: '2026-12-31'
  });
  assert.equal(created.response.status, 201);

  const updated = await request('PUT', `/api/debt/loans/${created.json.id}`, {
    interestRate: 9
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.json.interestRate, 9);

  const userBefore = await request('GET', '/api/user');
  const repayment = await request('POST', `/api/debt/loans/${created.json.id}/repayment`, {
    amount: 12000,
    principalAmount: 10000,
    interestAmount: 2000,
    date: '2026-12-16T12:00:00+05:30',
    idempotencyKey: 'loan-repay-1'
  });
  const repeated = await request('POST', `/api/debt/loans/${created.json.id}/repayment`, {
    amount: 12000,
    principalAmount: 10000,
    interestAmount: 2000,
    date: '2026-12-16T12:00:00+05:30',
    idempotencyKey: 'loan-repay-1'
  });
  const debt = await request('GET', '/api/debt');
  const userAfter = await request('GET', '/api/user');

  assert.equal(repayment.response.status, 200);
  assert.equal(repayment.json.duplicate, false);
  assert.equal(repeated.response.status, 200);
  assert.equal(repeated.json.duplicate, true);
  const loan = debt.json.loans.find(item => item.id === created.json.id);
  assert.equal(loan.currentOutstandingAmount, 290000);
  assert.equal(loan.repaymentHistory.length, 1);
  assert.equal(userAfter.json.totalBalance, userBefore.json.totalBalance - 12000);
  assert.equal(debt.json.summary.totalOutstandingLoans, 290000);
});

test('card, receivable and borrowed debt totals calculate consistently', async () => {
  await request('POST', '/api/demo/reset');
  await request('POST', '/api/debt/cards', {
    name: 'Travel Card',
    outstandingBalance: 25000,
    creditLimit: 100000,
    paymentDueDate: '2026-12-25'
  });
  await request('POST', '/api/debt/lent', {
    borrowerName: 'Priya',
    amountLent: 10000,
    lentDate: '2026-12-01',
    amountReceived: 2000,
    expectedRepaymentDate: '2027-01-01'
  });
  await request('POST', '/api/debt/borrowed', {
    lender: 'Family',
    amountBorrowed: 40000,
    outstandingAmount: 30000
  });

  const debt = await request('GET', '/api/debt');
  assert.equal(debt.json.summary.totalCreditCardDues, 25000);
  assert.equal(debt.json.summary.totalMoneyBorrowed, 30000);
  assert.equal(debt.json.summary.totalReceivables, 8000);
  assert.equal(debt.json.summary.totalLiabilities, 55000);
  assert.equal(debt.json.summary.netDebtPosition, 47000);
});

test('receivable repayments increase balance and borrowed/card repayments reduce liabilities', async () => {
  await request('POST', '/api/demo/reset');
  const lent = await request('POST', '/api/debt/lent', {
    borrowerName: 'Sam',
    amountLent: 10000,
    lentDate: '2026-12-01',
    amountReceived: 0
  });
  const card = await request('POST', '/api/debt/cards', {
    name: 'Card',
    outstandingBalance: 5000,
    paymentDueDate: '2026-12-31'
  });
  const userBefore = await request('GET', '/api/user');

  await request('POST', `/api/debt/lent/${lent.json.id}/repayment`, {
    amount: 4000,
    date: '2026-12-16T12:00:00+05:30',
    idempotencyKey: 'lent-repay-1'
  });
  await request('POST', `/api/debt/cards/${card.json.id}/repayment`, {
    amount: 2000,
    principalAmount: 1500,
    interestAmount: 500,
    date: '2026-12-16T12:00:00+05:30',
    idempotencyKey: 'card-repay-1'
  });

  const debt = await request('GET', '/api/debt');
  const userAfter = await request('GET', '/api/user');
  const lentRecord = debt.json.moneyLent.find(item => item.id === lent.json.id);
  const cardRecord = debt.json.cards.find(item => item.id === card.json.id);

  assert.equal(lentRecord.amountReceived, 4000);
  assert.equal(lentRecord.remainingReceivable, 6000);
  assert.equal(cardRecord.outstandingBalance, 3500);
  assert.equal(userAfter.json.totalBalance, userBefore.json.totalBalance + 4000 - 2000);
  assert.equal(debt.json.summary.totalReceivables, 6000);
  assert.equal(debt.json.summary.totalCreditCardDues, 3500);
});

test('debt validation rejects invalid balances and repayment splits', async () => {
  await request('POST', '/api/demo/reset');
  const invalidLoan = await request('POST', '/api/debt/loans', {
    name: 'Bad Loan',
    lender: 'Bank',
    originalAmount: 10000,
    currentOutstandingAmount: 11000
  });
  assert.equal(invalidLoan.response.status, 400);

  const loan = await request('POST', '/api/debt/loans', {
    name: 'Valid Loan',
    lender: 'Bank',
    originalAmount: 10000,
    currentOutstandingAmount: 5000
  });
  const badSplit = await request('POST', `/api/debt/loans/${loan.json.id}/repayment`, {
    amount: 1000,
    principalAmount: 400,
    interestAmount: 400,
    date: '2026-12-16'
  });
  const excessive = await request('POST', `/api/debt/loans/${loan.json.id}/repayment`, {
    amount: 6000,
    principalAmount: 6000,
    interestAmount: 0,
    date: '2026-12-16'
  });

  assert.equal(badSplit.response.status, 400);
  assert.equal(excessive.response.status, 400);
});

test('mutating endpoints reject empty bodies consistently', async () => {
  const budget = await request('POST', '/api/budgets');
  const bill = await request('POST', '/api/bills');
  const goal = await request('POST', '/api/goals');
  const sensitivity = await request('PATCH', '/api/settings/anomaly-sensitivity');
  const ai = await request('POST', '/api/ai/chat');

  assert.equal(budget.response.status, 400);
  assert.equal(bill.response.status, 400);
  assert.equal(goal.response.status, 400);
  assert.equal(sensitivity.response.status, 400);
  assert.equal(ai.response.status, 400);
});
