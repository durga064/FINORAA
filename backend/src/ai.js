import { recalculateGoalProjections, reconcileBudgets, sumMoney, toMinorUnit, toMajorUnit } from './financial.js';

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export function generateAIResponse(message, db) {
  reconcileBudgets(db);
  recalculateGoalProjections(db);

  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const income = Number(db.user?.monthlyIncome || 0);
  const upcomingBills = db.bills.filter(bill => bill.status === 'Upcoming');
  const billCommitments = sumMoney(upcomingBills.map(bill => bill.amount));
  const expenseCents = db.transactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + toMinorUnit(transaction.amount), 0);
  const expenses = toMajorUnit(expenseCents);
  const anomalies = db.anomalies.filter(alert => alert.status !== 'Resolved');

  if (/emi|afford/.test(lower)) {
    const emiMatch = text.match(/(?:₹\s*)?([\d][\d,]*)/);
    const requested = emiMatch ? Number(emiMatch[1].replace(/,/g, '')) : 10000;
    const assumedDiscretionary = expenses > 0
      ? expenses
      : 0;
    const available = income - billCommitments - assumedDiscretionary;
    const recommendedMax = Math.max(0, Math.round(available * 0.6));

    return {
      answer:
        `Calculation: monthly income ${formatINR(income)} minus upcoming commitments ${formatINR(billCommitments)} ` +
        `minus available expense history ${formatINR(expenses)} equals ${formatINR(available)} before the requested EMI.\n\n` +
        `A ${formatINR(requested)} EMI leaves ${formatINR(available - requested)} under this simple monthly-cashflow assumption.\n\n` +
        `Suggested EMI ceiling: ${formatINR(recommendedMax)}. This estimate assumes no other debt payments and uses recorded expense history as the discretionary baseline; it is not a loan approval.`,
      dataSummary: {
        monthlyIncome: income,
        existingCommitments: billCommitments,
        currentExpenses: expenses,
        netDisposable: available,
        requestedEMI: requested,
        recommendedMaxEMI: recommendedMax
      },
      explanationType: 'deterministic'
    };
  }

  if (/laptop|macbook|goal/.test(lower)) {
    const goal = db.goals.find(item => /macbook|laptop/i.test(item.title)) || db.goals[0];
    if (!goal) {
      return {
        answer: 'There is no financial goal data available. Create or load a goal before I can calculate a target-date estimate.',
        dataSummary: { goalAvailable: false },
        explanationType: 'deterministic'
      };
    }
    const remaining = Math.max(0, toMajorUnit(toMinorUnit(goal.targetAmount) - toMinorUnit(goal.currentAmount)));
    return {
      answer:
        `For **${goal.title}**, the target is ${formatINR(goal.targetAmount)}, saved amount is ${formatINR(goal.currentAmount)}, and remaining amount is ${formatINR(remaining)}.\n\n` +
        `Required monthly saving: ${formatINR(goal.monthlyRequiredSaving || 0)} based on the deadline and saved amount. ` +
        (goal.projectedDelayDays > 0
          ? `The current projection includes a ${goal.projectedDelayDays}-day delay: ${goal.delayReason}`
          : 'No budget-overrun delay is currently projected.'),
      dataSummary: {
        goalTitle: goal.title,
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        remaining,
        monthlyRequiredSaving: goal.monthlyRequiredSaving || 0,
        delayDays: goal.projectedDelayDays || 0
      },
      explanationType: 'deterministic'
    };
  }

  if (/spending|where|category|most/.test(lower)) {
    const sorted = [...db.budgets].sort((a, b) => toMinorUnit(b.spent) - toMinorUnit(a.spent));
    if (!sorted.length) {
      return {
        answer: 'No budget or spending data is available, so no category ranking can be calculated.',
        dataSummary: { categoryAvailable: false },
        explanationType: 'deterministic'
      };
    }
    const top = sorted.slice(0, 3).map((budget, index) => {
      const ratio = toMinorUnit(budget.planned) > 0
        ? Math.round((toMinorUnit(budget.spent) / toMinorUnit(budget.planned)) * 100)
        : 0;
      return `${index + 1}. **${budget.category}:** ${formatINR(budget.spent)} (${ratio}% of ${formatINR(budget.planned)} planned)`;
    }).join('\n');
    return {
      answer: `Highest recorded budget spending:\n\n${top}`,
      dataSummary: { topCategory: sorted[0].category, topSpent: sorted[0].spent },
      explanationType: 'deterministic'
    };
  }

  if (/unusual|anomaly|fraud|suspicious/.test(lower)) {
    if (!anomalies.length) {
      return {
        answer: 'No unresolved transaction anomaly alerts are available in the current backend data.',
        dataSummary: { anomaliesDetected: 0 },
        explanationType: 'deterministic'
      };
    }
    const top = [...anomalies].sort((a, b) => b.riskScore - a.riskScore)[0];
    return {
      answer:
        `The backend reports ${anomalies.length} unresolved alert(s). The highest-risk record is ${top.merchant} at ${formatINR(top.amount)} with risk score ${top.riskScore}/100 (${top.riskLevel}).\n\n` +
        `Reason: ${top.reason}\n\nThis is a deterministic risk indicator, not proof of fraud.`,
      dataSummary: { anomaliesDetected: anomalies.length, highestRisk: top.riskScore },
      explanationType: 'deterministic'
    };
  }

  const activeBudgets = db.budgets.filter(budget => toMinorUnit(budget.planned) > 0);
  const overBudget = activeBudgets.filter(budget => toMinorUnit(budget.spent) > toMinorUnit(budget.planned));
  const billText = upcomingBills.length
    ? `${upcomingBills.length} upcoming bill(s) totaling ${formatINR(billCommitments)}`
    : 'no upcoming bills';
  const budgetText = overBudget.length
    ? `over-budget categories: ${overBudget.map(budget => budget.category).join(', ')}`
    : 'no recorded budgets are over their planned amount';

  return {
    answer:
      `Current backend summary:\n• Monthly income: ${formatINR(income)}\n• Recorded expenses: ${formatINR(expenses)}\n• Bills: ${billText}\n• Budgets: ${budgetText}\n• Unresolved anomalies: ${anomalies.length}\n\n` +
      'These statements use persisted FINORAA data and simple arithmetic. No external LLM or financial advice service is connected.',
    dataSummary: {
      monthlyIncome: income,
      totalExpenses: expenses,
      upcomingBillCount: upcomingBills.length,
      upcomingCommitments: billCommitments,
      unresolvedAnomalies: anomalies.length
    },
    explanationType: 'deterministic'
  };
}
