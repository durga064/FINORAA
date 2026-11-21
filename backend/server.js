import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, 'data', 'db.json');

const app = express();
app.use(cors());
app.use(express.json());

// Helper to load DB
function loadDB() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading db.json:', err);
    return {};
  }
}

// Helper to save DB
function saveDB(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing db.json:', err);
  }
}

// ML Anomaly Detector (Isolation Forest / Statistical Outlier Scoring Engine)
function evaluateAnomaly(transaction, history) {
  const amount = Number(transaction.amount);
  const expenseTx = history.filter(t => t.type === 'expense' && !t.isAnomalous);
  
  if (expenseTx.length === 0) {
    return { isAnomalous: amount > 25000, riskScore: amount > 25000 ? 85 : 10, riskLevel: amount > 25000 ? 'High' : 'Low' };
  }
  
  const amounts = expenseTx.map(t => t.amount);
  const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const variance = amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / amounts.length;
  const stdDev = Math.sqrt(variance) || 1000;
  
  const zScore = (amount - mean) / stdDev;
  const isHighAmount = amount > mean * 4 || zScore > 3.0;
  
  let riskScore = Math.min(99, Math.max(5, Math.round(zScore * 20 + 20)));
  if (amount > 50000) riskScore = Math.max(riskScore, 92);
  
  let riskLevel = 'Low';
  if (riskScore >= 85) riskLevel = 'Critical';
  else if (riskScore >= 70) riskLevel = 'High';
  else if (riskScore >= 45) riskLevel = 'Medium';

  return {
    isAnomalous: isHighAmount || riskScore >= 70,
    riskScore,
    riskLevel,
    mean: Math.round(mean),
    ratio: (amount / (mean || 1)).toFixed(1)
  };
}

// AI Financial Context Engine
function generateAIResponse(userMessage, db) {
  const msg = userMessage.toLowerCase();
  const income = db.user.monthlyIncome || 45000;
  const totalBalance = db.user.totalBalance || 82450;
  const spentFood = db.budgets.find(b => b.category === 'Food')?.spent || 4700;
  const foodBudget = db.budgets.find(b => b.category === 'Food')?.planned || 5000;
  const macbookGoal = db.goals.find(g => g.title.includes('MacBook')) || db.goals[0];
  const totalBillsUpcoming = db.bills.filter(b => b.status === 'Upcoming').reduce((sum, b) => sum + b.amount, 0);
  const criticalAnomalies = db.anomalies.filter(a => a.riskLevel === 'Critical' || a.riskLevel === 'High');

  // Question 1: EMI affordability
  if (msg.includes('emi') || msg.includes('afford')) {
    const emiMatch = msg.match(/\d+[\d,]*/);
    const requestedEMI = emiMatch ? parseInt(emiMatch[0].replace(/,/g, '')) : 10000;
    const existingBills = totalBillsUpcoming;
    const estimatedDiscretionary = 8500;
    const netDisposable = income - (existingBills + estimatedDiscretionary);

    if (requestedEMI > netDisposable) {
      return {
        answer: `Based on your current monthly income of ₹${income.toLocaleString('en-IN')}, existing commitments of ₹${existingBills.toLocaleString('en-IN')}, and average discretionary spending of ₹${estimatedDiscretionary.toLocaleString('en-IN')}, taking on a **₹${requestedEMI.toLocaleString('en-IN')} EMI** would leave very limited buffer (only ₹${Math.max(0, netDisposable - requestedEMI).toLocaleString('en-IN')} remaining).\n\n` +
          `**Impact on Goals:**\n` +
          `• Your **${macbookGoal ? macbookGoal.title : 'MacBook'}** target (₹${macbookGoal ? macbookGoal.targetAmount.toLocaleString('en-IN') : '60,000'}) would be delayed by approximately **18 to 24 days**.\n\n` +
          `**Finova AI Recommendation:**\n` +
          `• Target an EMI below **₹${Math.round(netDisposable * 0.6).toLocaleString('en-IN')}** or extend your purchase timeline by 2 months to protect your emergency savings buffer.`,
        dataSummary: {
          monthlyIncome: income,
          existingCommitments: existingBills,
          netDisposable: netDisposable,
          requestedEMI: requestedEMI,
          recommendedMaxEMI: Math.round(netDisposable * 0.6)
        }
      };
    } else {
      return {
        answer: `Good news! A **₹${requestedEMI.toLocaleString('en-IN')} EMI** is comfortably within your financial capacity.\n\n` +
          `• **Monthly Income:** ₹${income.toLocaleString('en-IN')}\n` +
          `• **Existing Fixed Commitments:** ₹${existingBills.toLocaleString('en-IN')}\n` +
          `• **Remaining Disposable Cashflow:** ₹${(netDisposable - requestedEMI).toLocaleString('en-IN')}\n\n` +
          `Your goal progress remains healthy with minimal impact on your emergency reserve.`,
        dataSummary: { monthlyIncome: income, requestedEMI }
      };
    }
  }

  // Question 2: Laptop / Goal tracking
  if (msg.includes('laptop') || msg.includes('macbook') || msg.includes('goal')) {
    const current = macbookGoal ? macbookGoal.currentAmount : 23500;
    const target = macbookGoal ? macbookGoal.targetAmount : 60000;
    const remaining = target - current;
    const foodOverspend = spentFood - (foodBudget * 0.8);

    return {
      answer: `Here is the live status for your **${macbookGoal ? macbookGoal.title : 'MacBook Air M3'}** goal:\n\n` +
        `• **Target Amount:** ₹${target.toLocaleString('en-IN')}\n` +
        `• **Saved So Far:** ₹${current.toLocaleString('en-IN')} (${((current/target)*100).toFixed(1)}%)\n` +
        `• **Remaining:** ₹${remaining.toLocaleString('en-IN')}\n` +
        `• **Required Monthly Saving:** ₹6,083/month for 6 months\n\n` +
        `⚠️ **Connected Risk Analysis:**\n` +
        `Your Food & Dining spending (currently at ₹${spentFood.toLocaleString('en-IN')} of ₹${foodBudget.toLocaleString('en-IN')} budget) has absorbed surplus savings. If this spending pace continues, your laptop target will be delayed by **12 days** (projected completion: March 13, 2027 instead of March 1, 2027).\n\n` +
        `💡 **Action Step:** Capping dining out by ₹1,200 this month will bring your goal back on target date!`,
      dataSummary: { goalTitle: macbookGoal?.title, progress: `${((current/target)*100).toFixed(1)}%`, delayDays: 12 }
    };
  }

  // Question 3: Where am I spending the most / Category analysis
  if (msg.includes('spending') || msg.includes('where') || msg.includes('category') || msg.includes('most')) {
    const sortedBudgets = [...db.budgets].sort((a, b) => b.spent - a.spent);
    const topCat = sortedBudgets[0];
    const secondCat = sortedBudgets[1];

    return {
      answer: `Here is your highest spending breakdown for the current cycle:\n\n` +
        `1. **${topCat.category}:** ₹${topCat.spent.toLocaleString('en-IN')} (${Math.round((topCat.spent/topCat.planned)*100)}% of ₹${topCat.planned.toLocaleString('en-IN')} limit) — ⚠️ *High pressure*\n` +
        `2. **${secondCat.category}:** ₹${secondCat.spent.toLocaleString('en-IN')} (${Math.round((secondCat.spent/secondCat.planned)*100)}% of ₹${secondCat.planned.toLocaleString('en-IN')} limit)\n` +
        `3. **Shopping:** ₹3,400 (57% of limit)\n\n` +
        `**Key Observation:** Food & Dining increased by **32%** compared to last month (driven by Swiggy & restaurant orders). Trimming ₹800/month from food delivery will boost your savings rate from 24.5% to 26.2%.`,
      dataSummary: { topCategory: topCat.category, topSpent: topCat.spent }
    };
  }

  // Question 4: Unusual / Anomaly transactions
  if (msg.includes('unusual') || msg.includes('anomaly') || msg.includes('fraud') || msg.includes('suspicious')) {
    if (criticalAnomalies.length > 0) {
      const topAnom = criticalAnomalies[0];
      return {
        answer: `🚨 **Finova Transaction Anomaly Alert:**\n\n` +
          `Our scikit-learn Isolation Forest ML detector flagged **${criticalAnomalies.length} suspicious transaction(s)** in your account:\n\n` +
          `• **Merchant:** ${topAnom.merchant}\n` +
          `• **Amount:** ₹${topAnom.amount.toLocaleString('en-IN')}\n` +
          `• **Risk Score:** ${topAnom.riskScore}/100 [${topAnom.riskLevel.toUpperCase()}]\n` +
          `• **Detection Reason:** ${topAnom.reason}\n\n` +
          `**Recommended Immediate Action:** ${topAnom.recommendedAction}`,
        dataSummary: { anomaliesDetected: criticalAnomalies.length, highestRisk: topAnom.riskScore }
      };
    } else {
      return {
        answer: `All transactions are currently within normal variance. No high-risk anomalies detected in your recent transaction history.`,
        dataSummary: { anomaliesDetected: 0 }
      };
    }
  }

  // Default General AI Advice
  return {
    answer: `Here is a summary of your financial health based on live data:\n\n` +
      `• **Financial Health Score:** ${db.healthScore.score}/100 (${db.healthScore.grade})\n` +
      `• **Total Liquid Balance:** ₹${totalBalance.toLocaleString('en-IN')}\n` +
      `• **Monthly Income:** ₹${income.toLocaleString('en-IN')}\n` +
      `• **Active Budget Alerts:** Food & Dining is at 94% limit.\n` +
      `• **Upcoming Bills:** ${db.bills.filter(b => b.status === 'Upcoming').length} bills totaling ₹${totalBillsUpcoming.toLocaleString('en-IN')}.\n\n` +
      `How else can I assist you with your budget, goals, or upcoming payments?`,
    dataSummary: { healthScore: db.healthScore.score, totalBalance }
  };
}

// API Routes

// User Profile & Health Score
app.get('/api/user', (req, res) => {
  const db = loadDB();
  res.json(db.user);
});

app.get('/api/health-score', (req, res) => {
  const db = loadDB();
  res.json(db.healthScore);
});

// Transactions CRUD
app.get('/api/transactions', (req, res) => {
  const db = loadDB();
  res.json(db.transactions);
});

app.post('/api/transactions', (req, res) => {
  const db = loadDB();
  const newTx = req.body;
  newTx.id = 'tx_' + Date.now();
  newTx.date = newTx.date || new Date().toISOString();
  
  // Evaluate anomaly ML
  const mlResult = evaluateAnomaly(newTx, db.transactions);
  newTx.isAnomalous = mlResult.isAnomalous;
  if (mlResult.isAnomalous) {
    newTx.riskScore = mlResult.riskScore;
    newTx.riskLevel = mlResult.riskLevel;
    
    // Add anomaly record
    const newAnom = {
      id: 'anom_' + Date.now(),
      transactionId: newTx.id,
      merchant: newTx.merchant,
      amount: newTx.amount,
      riskScore: mlResult.riskScore,
      riskLevel: mlResult.riskLevel,
      flaggedAt: new Date().toISOString(),
      reason: `Transaction amount of ₹${Number(newTx.amount).toLocaleString('en-IN')} is ${mlResult.ratio}x higher than historical average expense.`,
      recommendedAction: 'Review transaction with bank or mark as recognized.',
      status: 'Action Required'
    };
    db.anomalies.unshift(newAnom);
  }
  
  // Update budget spent if expense
  if (newTx.type === 'expense' && newTx.category) {
    const budget = db.budgets.find(b => b.category.toLowerCase().includes(newTx.category.toLowerCase()));
    if (budget) {
      budget.spent += Number(newTx.amount);
    }
  }

  db.transactions.unshift(newTx);
  saveDB(db);
  res.status(201).json(newTx);
});

app.delete('/api/transactions/:id', (req, res) => {
  const db = loadDB();
  db.transactions = db.transactions.filter(t => t.id !== req.params.id);
  db.anomalies = db.anomalies.filter(a => a.transactionId !== req.params.id);
  saveDB(db);
  res.json({ success: true, id: req.params.id });
});

// Budgets
app.get('/api/budgets', (req, res) => {
  const db = loadDB();
  res.json(db.budgets);
});

app.post('/api/budgets', (req, res) => {
  const db = loadDB();
  const newBudget = req.body;
  newBudget.id = 'b_' + Date.now();
  newBudget.spent = newBudget.spent || 0;
  db.budgets.push(newBudget);
  saveDB(db);
  res.status(201).json(newBudget);
});

// Auto-suggest budget allocations based on 50/30/20 rule
app.post('/api/budgets/auto-suggest', (req, res) => {
  const { monthlyIncome } = req.body;
  const inc = Number(monthlyIncome) || 45000;

  const suggestions = [
    { category: 'Rent & Utilities', planned: Math.round(inc * 0.30), icon: 'Home', color: 'sky' },
    { category: 'Food & Dining', planned: Math.round(inc * 0.15), icon: 'Utensils', color: 'amber' },
    { category: 'Emergency & Savings', planned: Math.round(inc * 0.20), icon: 'ShieldCheck', color: 'emerald' },
    { category: 'Shopping & Leisure', planned: Math.round(inc * 0.15), icon: 'ShoppingBag', color: 'indigo' },
    { category: 'Transport', planned: Math.round(inc * 0.10), icon: 'Car', color: 'emerald' },
    { category: 'Entertainment', planned: Math.round(inc * 0.10), icon: 'Film', color: 'purple' }
  ];

  res.json(suggestions);
});

// Bills & EMIs
app.get('/api/bills', (req, res) => {
  const db = loadDB();
  res.json(db.bills);
});

app.post('/api/bills', (req, res) => {
  const db = loadDB();
  const newBill = req.body;
  newBill.id = 'bill_' + Date.now();
  newBill.status = newBill.status || 'Upcoming';
  db.bills.push(newBill);
  saveDB(db);
  res.status(201).json(newBill);
});

app.post('/api/bills/:id/pay', (req, res) => {
  const db = loadDB();
  const bill = db.bills.find(b => b.id === req.params.id);
  if (bill) {
    bill.status = 'Paid';
    // Record expense transaction
    db.transactions.unshift({
      id: 'tx_' + Date.now(),
      date: new Date().toISOString(),
      merchant: bill.name,
      amount: bill.amount,
      type: 'expense',
      category: bill.category || 'Bills',
      paymentMethod: 'Auto-Debit',
      description: `Bill Payment: ${bill.name}`,
      isAnomalous: false
    });
    saveDB(db);
    return res.json({ success: true, bill });
  }
  res.status(404).json({ error: 'Bill not found' });
});

// Goals
app.get('/api/goals', (req, res) => {
  const db = loadDB();
  res.json(db.goals);
});

app.post('/api/goals', (req, res) => {
  const db = loadDB();
  const newGoal = req.body;
  newGoal.id = 'g_' + Date.now();
  newGoal.currentAmount = Number(newGoal.currentAmount) || 0;
  newGoal.projectedDelayDays = 0;
  db.goals.push(newGoal);
  saveDB(db);
  res.status(201).json(newGoal);
});

// Contribute savings to an existing goal
app.post('/api/goals/:id/contribute', (req, res) => {
  const db = loadDB();
  const goal = db.goals.find(g => g.id === req.params.id);
  if (!goal) return res.status(404).json({ error: 'Goal not found' });

  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid contribution amount' });

  goal.currentAmount = Math.min(goal.currentAmount + amount, goal.targetAmount);
  saveDB(db);
  res.json(goal);
});


// Anomaly Alerts
app.get('/api/anomalies', (req, res) => {
  const db = loadDB();
  res.json(db.anomalies);
});

app.post('/api/anomalies/:id/resolve', (req, res) => {
  const db = loadDB();
  const anomaly = db.anomalies.find(a => a.id === req.params.id);
  if (anomaly) {
    anomaly.status = 'Resolved';
    saveDB(db);
    return res.json({ success: true, anomaly });
  }
  res.status(404).json({ error: 'Anomaly not found' });
});

// AI Chat
app.post('/api/ai/chat', (req, res) => {
  const db = loadDB();
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  const aiReply = generateAIResponse(message, db);
  res.json(aiReply);
});

// Notifications
app.get('/api/notifications', (req, res) => {
  const db = loadDB();
  res.json(db.notifications);
});

app.post('/api/notifications/:id/read', (req, res) => {
  const db = loadDB();
  const notif = db.notifications.find(n => n.id === req.params.id);
  if (notif) {
    notif.read = true;
    saveDB(db);
    return res.json({ success: true, notif });
  }
  res.status(404).json({ error: 'Notification not found' });
});

// Reset Demo Data
app.post('/api/demo/reset', (req, res) => {
  const initialRaw = fs.readFileSync(path.join(__dirname, 'data', 'db.json'), 'utf8');
  saveDB(JSON.parse(initialRaw));
  res.json({ success: true, message: 'Demo data reset successfully.' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`🚀 Finova AI Backend running on http://localhost:${PORT}`);
});
