# Finova AI — AI-Powered Personal Financial Management & Intelligent Decision Support System

> **Hackathon Production MVP**  
> *"Understand your money → Detect problems → Predict consequences → Recommend actions."*

Finova AI is a startup-grade, production-quality personal financial intelligence platform built for modern consumers and young professionals. Instead of acting as a static transaction tracker, Finova AI establishes connected financial telemetry across income, category budgets, recurring bills, financial goals, and transaction anomalies.

---

## 🌟 Core Differentiator: Connected Financial Intelligence

When spending fluctuates, Finova AI dynamically calculates ripple effects across all modules:

```
[Expense Analytics] ──► Detects Food & Dining spike (94% of budget)
                             │
                             ▼
[Smart Budget Planner] ─► Triggers warning state & remaining buffer alert
                             │
                             ▼
[Financial Goals] ──────► Calculates projected delay from actual budget and savings data
                             │
                             ▼
[Finova AI Assistant] ──► Explains exact math proof & recommends saving ₹1,200/mo
```

---

## 🚀 Key Features & Modules

1. **Intelligent Overview Dashboard**:
   - 4 Live KPI Cards (Total Balance ₹82,450, Income ₹45,000, Expenses ₹24,800, Savings Rate 24.5%).
   - **AI Financial Health Score Gauge (82/100)** with breakdown across Spending, Savings, Debt, Emergency Reserve, and Goals.
   - Interactive Recharts (Income vs Expenses, Spending Trends, Category Donut, Savings Progress).
   - Upcoming Payments list & Connected AI Insights cards.

2. **Transactions Ledger**:
   - Complete CRUD management with real-time auto-categorization.
   - Filters (Search, Type, Category, Date, Sort).
   - Machine Learning anomaly highlight badge (`CRITICAL ANOMALY` for ₹75,000 transaction).

3. **Smart Budget Planner**:
   - Baseline Monthly Income adjustment.
   - **50/30/20 Auto-Budget Allocation Generator**.
   - Category progress bars with visual warning thresholds (85% and 100%).

4. **Bills & EMI Manager**:
   - Recurring payments calendar (Utilities, Rent, Broadband, Laptop EMI, Subscriptions).
   - Status views (`Upcoming`, `Paid`, `Overdue`).
   - One-click `Pay Now` action connected to expense ledger.

5. **Financial Goals**:
   - Dynamic target tracking (MacBook Air M3, 6-Month Emergency Reserve, Goa Vacation).
   - Monthly required savings calculator.
   - **Connected Delay Warning Alert** calculated from current budget overruns and savings progress.
   - Confetti celebration upon completing goals!

6. **Fraud / Transaction Anomaly Detection**:
   - Powered by explainable statistical median, frequency, amount-ratio, and time heuristics.
   - Flagged ₹75,000 offshore transaction diagnosis (Risk Score: 95/100, Critical).
   - Recommended actions & `Mark as Safe / Recognized` resolution option.

7. **Finova AI Financial Assistant**:
   - Data-aware conversational AI assistant.
   - Ingests real-time user metrics (Income, Expenses, Budgets, EMIs, Goals, Anomalies).
   - Quick prompt pills (`Can I afford a ₹10,000 EMI?`, `Can I still reach my laptop goal in 6 months?`, `Where am I spending the most?`).
   - Generates mathematical proof cards and actionable recommendations.

8. **Financial Reports & Statements**:
   - Monthly, Quarterly, and Yearly statements.
   - Printable audit-ready report layout and one-click **Export CSV** capability.

9. **Settings & Hackathon Controls**:
   - ML Anomaly sensitivity threshold slider.
   - One-click **Reset Demo Data** button to reload initial demo state anytime.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons, Canvas-Confetti.
- **Backend API**: Node.js Express (`backend/server.js`) running on port 8000.
- **Anomaly Detection**: Explainable statistical median/ratio/frequency/time heuristics. IsolationForest is not currently implemented.
- **AI Engine**: Deterministic financial calculations with data-grounded, rule-based response generation. No external LLM is connected.
- **Database**: Immutable demo seed (`backend/data/seed.json`) and runtime database (`backend/data/db.json`).

### Persistence and API behavior

- `backend/data/seed.json` is the reset source and must not be modified by API operations.
- `backend/data/db.json` is created at startup when missing and preserves mutations across normal restarts.
- Corrupt runtime JSON is backed up as `backend/data/db.json.corrupt-*` and restored from the seed.
- Demo reset copies the immutable seed into the runtime database.
- Bill payment operations are idempotent and create at most one linked expense transaction.
- Transaction edit uses `PUT /api/transactions/:id`; profile uses `PATCH /api/user`; anomaly sensitivity uses `PATCH /api/settings/anomaly-sensitivity`.
- Financial balance accounting: `totalBalance` is liquid balance. Goal contributions reduce liquid balance and increase `goal.currentAmount` as earmarked savings; they are internal transfers, not expenses.
- `netSavings` is income minus expenses. `netWorth` is liquid balance plus goal savings. Neither report totals nor net worth are changed incorrectly by a goal transfer.
- Reports use Asia/Kolkata calendar boundaries. Monthly, quarterly, and yearly dates are converted to UTC instants that include the IST offset.

---

## 💻 Setup & Local Run Instructions

### Prerequisites
- Node.js (v20.19+ or v22.12+) & npm

### 1. Start the Backend API (Port 8000)
```bash
cd backend
npm install
npm start
```
*Backend will run on `http://localhost:8000`*

### 2. Start the Frontend Application (Port 5180)
```bash
cd frontend
npm install
npm run dev
```
*Frontend will run on `http://localhost:5180`*

---

## 🏆 Hackathon Demo Walkthrough Flow

Follow this 7-step presentation story using the top **Hackathon Demo Bar**:

1. **Step 1 — Dashboard**: Open Overview. Point out **Financial Health Score (82/100)** & 4 KPI cards.
2. **Step 2 — Transactions**: Open Transactions. Highlight normal spending and the flagged **₹75,000 anomaly**.
3. **Step 3 — Fraud Alerts**: Open Fraud Alerts. Explain the statistical risk diagnosis and its factors.
4. **Step 4 — Budgets**: Open Smart Budgets. Show the live utilization and warning state.
5. **Step 5 — Financial Goals**: Open Financial Goals. Show the backend-calculated projection.
6. **Step 6 — Ask AI Assistant**: Open AI Assistant. Click prompt pill: `"Can I still reach my laptop goal in 6 months?"`.
7. **Step 7 — AI Recommendation**: Click prompt pill: `"Can I afford a ₹10,000 EMI?"` to demonstrate data-driven financial advice with exact mathematical proofs.

---

## 🔑 Demo Account Credentials

- **User**: Alex Morgan
- **Email**: `alex.morgan@finova.ai`
- **Income**: ₹45,000 / month
- **Demo Account**: Pre-populated with 16+ transactions, 6 budgets, 5 bills, 3 goals, and 2 anomaly alerts.

---

## 📄 Responsible Finance Disclaimer

*Finova AI provides informational financial insights based on user-provided telemetry and statistical heuristics. It does not replace licensed financial advisory services.*
