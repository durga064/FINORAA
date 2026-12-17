export function toMinorUnit(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) throw new Error('Amount must be finite');
  return Math.round((value + Number.EPSILON) * 100);
}

export function toMajorUnit(cents) {
  return Math.round(Number(cents)) / 100;
}

export function sumMoney(values) {
  return toMajorUnit(values.reduce((total, value) => total + toMinorUnit(value || 0), 0));
}

export function getIndianCalendarParts(date) {
  const instant = parseIndianInstant(date);
  if (Number.isNaN(instant.getTime())) return null;
  const ist = new Date(instant.getTime() + 330 * 60 * 1000);
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth(),
    day: ist.getUTCDate()
  };
}

export function parseIndianInstant(value) {
  if (value instanceof Date) return value;
  if (typeof value !== 'string' || !value.trim()) return new Date(NaN);
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return new Date(`${text}T00:00:00+05:30`);
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(text) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    return new Date(`${text}+05:30`);
  }
  return new Date(text);
}

function normalized(value) {
  return String(value || '').trim().toLowerCase();
}

export function findBudgetForCategory(budgets, category) {
  const target = normalized(category);
  if (!target) return null;
  return budgets.find(budget => {
    const budgetCategory = normalized(budget.category);
    return budgetCategory === target
      || budgetCategory.includes(target)
      || target.includes(budgetCategory);
  }) || null;
}

export function reconcileBudgets(db) {
  const centsByBudget = new Map(db.budgets.map(budget => [budget.id, 0]));

  for (const transaction of db.transactions) {
    if (transaction.type !== 'expense') continue;
    const budget = findBudgetForCategory(db.budgets, transaction.category);
    if (!budget) continue;
    centsByBudget.set(budget.id, (centsByBudget.get(budget.id) || 0) + toMinorUnit(transaction.amount));
  }

  for (const budget of db.budgets) {
    budget.spent = toMajorUnit(centsByBudget.get(budget.id) || 0);
  }
  return db.budgets;
}

export function getReportPeriod(period, transactions = [], referenceDate) {
  const requested = ['monthly', 'quarterly', 'yearly'].includes(period) ? period : 'monthly';
  const IST_OFFSET_MS = 330 * 60 * 1000;

  let year;
  let month;
  if (typeof referenceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate)) {
    [year, month] = referenceDate.split('-').slice(0, 2).map(Number);
    month -= 1;
  } else {
    const reference = referenceDate ? new Date(referenceDate) : new Date();
    if (!reference || Number.isNaN(reference.getTime())) {
      throw new Error('Invalid report reference date');
    }
    const istInstant = new Date(reference.getTime() + IST_OFFSET_MS);
    year = istInstant.getUTCFullYear();
    month = istInstant.getUTCMonth();
  }
  let start;
  let end;

  if (requested === 'monthly') {
    start = new Date(Date.UTC(year, month, 1) - IST_OFFSET_MS);
    end = new Date(Date.UTC(year, month + 1, 1) - IST_OFFSET_MS);
  } else if (requested === 'quarterly') {
    const quarterStartMonth = Math.floor(month / 3) * 3;
    start = new Date(Date.UTC(year, quarterStartMonth, 1) - IST_OFFSET_MS);
    end = new Date(Date.UTC(year, quarterStartMonth + 3, 1) - IST_OFFSET_MS);
  } else {
    start = new Date(Date.UTC(year, 0, 1) - IST_OFFSET_MS);
    end = new Date(Date.UTC(year + 1, 0, 1) - IST_OFFSET_MS);
  }

  return {
    period: requested,
    startDate: start.toISOString(),
    endDateExclusive: end.toISOString()
  };
}

export function filterTransactionsForReport(transactions, period, referenceDate) {
  const range = getReportPeriod(period, transactions, referenceDate);
  const startMs = new Date(range.startDate).getTime();
  const endMs = new Date(range.endDateExclusive).getTime();
  return {
    ...range,
    transactions: transactions.filter(transaction => {
      const transactionDate = parseIndianInstant(transaction.date).getTime();
      return !Number.isNaN(transactionDate) && transactionDate >= startMs && transactionDate < endMs;
    })
  };
}

export function calculateDebtPosition(db) {
  const sum = values => values.reduce((total, value) => total + toMinorUnit(value || 0), 0);
  const totalOutstandingLoans = sum((db.debtLoans || []).map(record => record.currentOutstandingAmount));
  const totalCreditCardDues = sum((db.debtCreditCards || []).map(record => record.outstandingBalance));
  const totalMoneyBorrowed = sum((db.debtBorrowed || []).map(record => record.outstandingAmount));
  const totalReceivables = sum((db.debtReceivables || []).map(record => record.remainingReceivable));
  const totalLiabilities = totalOutstandingLoans + totalCreditCardDues + totalMoneyBorrowed;

  return {
    totalOutstandingLoans: toMajorUnit(totalOutstandingLoans),
    totalCreditCardDues: toMajorUnit(totalCreditCardDues),
    totalMoneyBorrowed: toMajorUnit(totalMoneyBorrowed),
    totalReceivables: toMajorUnit(totalReceivables),
    totalLiabilities: toMajorUnit(totalLiabilities),
    netDebtPosition: toMajorUnit(totalLiabilities - totalReceivables)
  };
}

export function calculateDashboard(db) {
  /*
   * Accounting model:
   * - totalBalance is liquid balance: deposits and income increase it; expenses and goal transfers reduce it.
   * - Goal currentAmount is earmarked savings, not an expense and not part of totalBalance.
   * - netSavings is income minus expenses for a period, excluding internal goal transfers.
   * - netWorth is liquid balance plus all goal savings and excludes bill/government liabilities.
   */
  reconcileBudgets(db);
  const incomeCents = db.transactions
    .filter(transaction => transaction.type === 'income')
    .reduce((sum, transaction) => sum + toMinorUnit(transaction.amount), 0);
  const expenseCents = db.transactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + toMinorUnit(transaction.amount), 0);

  const upcomingBills = db.bills.filter(bill => bill.status === 'Upcoming');
  const anomalies = db.anomalies.filter(alert => alert.status !== 'Resolved');
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const dueThisWeekCents = upcomingBills
    .filter(bill => {
      const due = /^\d{4}-\d{2}-\d{2}$/.test(bill.dueDate)
        ? new Date(`${bill.dueDate}T00:00:00+05:30`)
        : new Date(bill.dueDate);
      return !Number.isNaN(due.getTime()) && due >= now && due <= inSevenDays;
    })
    .reduce((sum, bill) => sum + toMinorUnit(bill.amount), 0);

  const netCents = incomeCents - expenseCents;
  const income = toMajorUnit(incomeCents);
  const expenses = toMajorUnit(expenseCents);
  const goalSavingsCents = (db.goals || [])
    .reduce((sum, goal) => sum + toMinorUnit(goal.currentAmount || 0), 0);
  const savingsRate = income > 0
    ? Number((((incomeCents - expenseCents) / 100) / income * 100).toFixed(1))
    : 0;

  const categoryTotals = new Map();
  for (const transaction of db.transactions) {
    if (transaction.type !== 'expense') continue;
    const category = transaction.category || 'Other';
    categoryTotals.set(category, (categoryTotals.get(category) || 0) + toMinorUnit(transaction.amount));
  }

  const monthlyTotals = new Map();
  for (const transaction of db.transactions) {
    const parts = getIndianCalendarParts(transaction.date);
    if (!parts) continue;
    const key = `${parts.year}-${String(parts.month + 1).padStart(2, '0')}`;
    const current = monthlyTotals.get(key) || { incomeCents: 0, expenseCents: 0 };
    if (transaction.type === 'income') current.incomeCents += toMinorUnit(transaction.amount);
    if (transaction.type === 'expense') current.expenseCents += toMinorUnit(transaction.amount);
    monthlyTotals.set(key, current);
  }
  const monthlyData = [...monthlyTotals.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, values]) => ({
      month: key,
      Income: toMajorUnit(values.incomeCents),
      Expense: toMajorUnit(values.expenseCents)
    }));

  const openingBalanceCents = toMinorUnit(db.user.totalBalance) - netCents;
  let runningBalanceCents = openingBalanceCents;
  const savingsTrend = monthlyData.map(entry => {
    runningBalanceCents += toMinorUnit(entry.Income) - toMinorUnit(entry.Expense);
    return { month: entry.month, savings: toMajorUnit(runningBalanceCents) };
  });
  const debtPosition = calculateDebtPosition(db);

  return {
    balance: toMajorUnit(toMinorUnit(db.user.totalBalance)),
    monthlyIncome: toMajorUnit(toMinorUnit(db.user.monthlyIncome)),
    expenses,
    income,
    netSavings: toMajorUnit(netCents),
    savingsRate,
    goalSavings: toMajorUnit(goalSavingsCents),
    netWorth: toMajorUnit(toMinorUnit(db.user.totalBalance) + goalSavingsCents),
    debtPosition,
    upcomingBills,
    dueThisWeek: toMajorUnit(dueThisWeekCents),
    activeAnomalies: anomalies.length,
    categoryBreakdown: [...categoryTotals.entries()]
      .map(([category, cents]) => ({ category, amount: toMajorUnit(cents) }))
      .sort((left, right) => right.amount - left.amount),
    monthlyData,
    savingsTrend
  };
}

export function recalculateGoalProjections(db) {
  const now = new Date();
  for (const goal of db.goals) {
    const targetCents = toMinorUnit(goal.targetAmount);
    const currentCents = toMinorUnit(goal.currentAmount);
    const deadline = new Date(goal.deadline);
    const remaining = Math.max(0, targetCents - currentCents);
    if (remaining === 0) {
      goal.projectedDelayDays = 0;
      goal.delayReason = null;
      goal.monthlyRequiredSaving = 0;
      goal.status = 'Completed';
      continue;
    }

    const monthsRemaining = Number.isNaN(deadline.getTime())
      ? 1
      : Math.max(0, (deadline.getFullYear() - now.getFullYear()) * 12 + (deadline.getMonth() - now.getMonth()));
    const effectiveMonths = monthsRemaining === 0 ? 1 : monthsRemaining;
    const monthlyRequirement = remaining === 0 ? 0 : Math.ceil(toMajorUnit(remaining) / effectiveMonths);
    const budgetOverrunCents = (db.budgets || []).reduce((total, budget) => {
      return total + Math.max(0, toMinorUnit(budget.spent) - toMinorUnit(budget.planned));
    }, 0);

    let delayDays = 0;
    if (monthsRemaining === 0) {
      delayDays = Math.ceil(toMajorUnit(remaining) / 30);
    } else if (budgetOverrunCents > 0 && monthlyRequirement > 0) {
      const monthlyOverrun = toMajorUnit(budgetOverrunCents) / effectiveMonths;
      delayDays = Math.min(90, Math.ceil(monthlyOverrun / monthlyRequirement * 30));
    }

    goal.projectedDelayDays = delayDays;
    goal.delayReason = delayDays > 0
      ? `Projected delay from ₹${toMajorUnit(budgetOverrunCents).toLocaleString('en-IN')} in combined budget overruns and the remaining deadline.`
      : null;
    goal.monthlyRequiredSaving = monthlyRequirement;
    goal.status = delayDays > 0 ? 'Delayed' : 'On Track';
  }
  return db.goals;
}
