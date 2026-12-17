import { toMinorUnit, toMajorUnit, parseIndianInstant } from './financial.js';

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function evaluateAnomaly(transaction, history, sensitivity = 85) {
  if (transaction.type !== 'expense') {
    return {
      isAnomalous: false,
      riskScore: 0,
      riskLevel: 'Low',
      reasons: ['Income transactions are not fraud-scored.'],
      method: 'Statistical z-score/median and frequency heuristic (not IsolationForest ML)'
    };
  }

  const threshold = Math.min(95, Math.max(50, Number(sensitivity) || 85));
  const amountCents = toMinorUnit(transaction.amount);
  const expenses = history.filter(item => item.type === 'expense');
  const amountHistory = expenses.map(item => toMinorUnit(item.amount));
  const categoryHistory = expenses
    .filter(item => String(item.category).toLowerCase() === String(transaction.category).toLowerCase())
    .map(item => toMinorUnit(item.amount));

  const baselineAmount = median(categoryHistory.length >= 3 ? categoryHistory : amountHistory);
  const amountRatio = baselineAmount > 0 ? amountCents / baselineAmount : 0;
  const amountScore = amountRatio >= 8 ? 85 : amountRatio >= 4 ? 65 : amountRatio >= 2.5 ? 40 : 0;

  const recentCategoryCount = categoryHistory.filter(item => item > 0).length;
  const frequencyScore = recentCategoryCount === 0 && expenses.length >= 5 ? 20 : 0;

  const now = parseIndianInstant(transaction.date || Date.now());
  let hour = 12;
  if (!Number.isNaN(now.getTime())) {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(now).find(part => part.type === 'hour');
    hour = formatted ? Number(formatted.value) : 12;
  }
  const timeScore = hour >= 0 && hour <= 5 ? 15 : 0;

  const firstTimeCategory = categoryHistory.length === 0 && expenses.length >= 5;
  const categoryScore = firstTimeCategory ? 15 : 0;

  let riskScore = Math.min(100, amountScore + frequencyScore + timeScore + categoryScore);

  // Absolute amount checks supplement, rather than replace, historical ratios.
  // ₹50,000 and ₹100,000 are expressed as 5,000,000 and 10,000,000 paise.
  if (amountCents >= 10000000) {
    riskScore = Math.max(riskScore, 95);
  } else if (amountCents >= 5000000) {
    riskScore = Math.max(riskScore, amountScore >= 65 ? 85 : 78);
  }

  const reasons = [];
  if (amountRatio >= 2.5) reasons.push(`Amount is ${amountRatio.toFixed(1)}x the historical median for this category or account.`);
  if (frequencyScore) reasons.push('This category is new compared with the available expense history.');
  if (timeScore) reasons.push(`Transaction occurred during a low-activity hour (${String(hour).padStart(2, '0')}:00).`);
  if (categoryScore) reasons.push('The transaction category has not appeared in sufficient historical data.');
  if (!reasons.length) reasons.push('The transaction is within the available historical range.');

  let riskLevel = 'Low';
  if (riskScore >= 85) riskLevel = 'Critical';
  else if (riskScore >= 70) riskLevel = 'High';
  else if (riskScore >= 45) riskLevel = 'Medium';

  return {
    isAnomalous: riskScore >= threshold,
    riskScore,
    riskLevel,
    reasons,
    baselineAmount: toMajorUnit(baselineAmount),
    sensitivity: threshold,
    method: 'Statistical z-score/median and frequency heuristic (not IsolationForest ML)'
  };
}
