import React from 'react';
import { useFinance } from '../context/FinanceContext';
import { HealthScoreGauge } from '../components/HealthScoreGauge';
import { HackathonDemoBar } from '../components/HackathonDemoBar';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
  ArrowUpRight, 
  Calendar, 
  Lightbulb, 
  ArrowRight,
  Clock
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart as RechartsPie, 
  Pie, 
  Cell, 
  AreaChart, 
  Area 
} from 'recharts';

// Dynamic greeting based on actual time of day
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

export const DashboardPage: React.FC = () => {
  const { user, healthScore, dashboard, budgets, goals, bills, setCurrentTab, payBill } = useFinance();

  // Financial KPI Metrics
  const balance = dashboard?.balance ?? user?.totalBalance ?? 0;
  const income = dashboard?.monthlyIncome ?? user?.monthlyIncome ?? 0;
  const expenses = dashboard?.expenses ?? 0;
  const savingsRate = dashboard?.savingsRate ?? user?.savingsRate ?? 0;
  const topBudget = [...budgets].sort((left, right) =>
    (right.spent / Math.max(1, right.planned)) - (left.spent / Math.max(1, left.planned)))[0];

  // Chart Data
  const monthlyData = dashboard?.monthlyData || [];

  const categoryColors = ['#38bdf8', '#f59e0b', '#6366f1', '#10b981', '#a855f7'];
  const categoryPieData = (dashboard?.categoryBreakdown || []).map((item, index) => ({
    name: item.category,
    value: item.amount,
    color: categoryColors[index % categoryColors.length]
  }));
  const totalPieValue = categoryPieData.reduce((sum, c) => sum + c.value, 0);

  const savingsTrend = dashboard?.savingsTrend || [];

  const upcomingBills = bills.filter(b => b.status === 'Upcoming').slice(0, 3);

  // Compute "total due this week" from actual bills — next 7 days
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const totalDueThisWeek = bills
    .filter(b => {
      if (b.status !== 'Upcoming') return false;
      const due = new Date(b.dueDate);
      return due >= now && due <= in7Days;
    })
    .reduce((sum, b) => sum + b.amount, 0);

  // Connected AI Insights
  const topGoal = [...goals].sort((left, right) => (right.projectedDelayDays || 0) - (left.projectedDelayDays || 0))[0];
  const insights = [
    {
      id: 1,
      severity: 'warning',
      title: topBudget ? `${topBudget.category} Budget Status` : 'Budget Status',
      message: topBudget
        ? `${topBudget.category} spending is ₹${topBudget.spent.toLocaleString('en-IN')} of ₹${topBudget.planned.toLocaleString('en-IN')} planned.`
        : 'No budget data is available.',
      actionText: 'View Food Budget',
      actionTab: 'budgets',
    },
    {
      id: 2,
      severity: 'info',
      title: 'Savings Rate Optimization',
      message: `Your backend-calculated savings rate is ${dashboard?.savingsRate ?? 0}%.`,
      actionText: 'Ask AI Advice',
      actionTab: 'assistant',
    },
    {
      id: 3,
      severity: 'critical',
      title: topGoal ? 'Goal Timeline Pressure' : 'Goal Timeline',
      message: topGoal
        ? `${topGoal.title} is ${topGoal.status || 'on track'}${(topGoal.projectedDelayDays || 0) > 0 ? ` with a ${topGoal.projectedDelayDays}-day projected delay` : ''}.`
        : 'No financial goal data is available.',
      actionText: 'Check Goal Projection',
      actionTab: 'goals',
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Hackathon Demo Flow Banner */}
      <HackathonDemoBar />

      {/* Header Greeting — dynamic by time of day */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            {getGreeting()}, {user?.name.split(' ')[0] || 'Alex'} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-1">Here is your latest connected financial overview.</p>
        </div>

        <button 
          onClick={() => setCurrentTab('assistant')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-indigo-500/25 transition-all"
        >
          <span>Ask Finova AI</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Balance */}
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Balance</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-white tracking-tight">₹{balance.toLocaleString('en-IN')}</h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-400 font-semibold">
              <ArrowUpRight className="w-4 h-4" />
              <span>₹{(dashboard?.netSavings ?? 0).toLocaleString('en-IN')} net savings</span>
            </div>
          </div>
        </div>

        {/* Card 2: Monthly Income */}
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Monthly Income</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-white tracking-tight">₹{income.toLocaleString('en-IN')}</h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-400 font-medium">
              <span>Salary + Freelance</span>
            </div>
          </div>
        </div>

        {/* Card 3: Monthly Expenses */}
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Monthly Expenses</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-white tracking-tight">₹{expenses.toLocaleString('en-IN')}</h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-400 font-semibold">
              <ArrowUpRight className="w-4 h-4" />
              <span>
                {topBudget
                  ? `${Math.round((topBudget.spent / Math.max(1, topBudget.planned)) * 100)}% ${topBudget.category} budget used`
                  : 'No budget pressure data'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Savings Rate */}
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Savings Rate</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-white tracking-tight">{savingsRate}%</h3>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-400 font-semibold">
              <ArrowUpRight className="w-4 h-4" />
              <span>
                Goal savings ₹{(dashboard?.goalSavings ?? 0).toLocaleString('en-IN')} · Net worth ₹{(dashboard?.netWorth ?? 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Financial Health Score & Upcoming Payments Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <HealthScoreGauge healthScore={healthScore} />
        </div>

        {/* Upcoming Payments Widget */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <h3 className="font-bold text-base text-white">Upcoming Payments</h3>
              </div>
              <button 
                onClick={() => setCurrentTab('bills')}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {upcomingBills.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No upcoming bills this week.</p>
              ) : (
                upcomingBills.map((b) => (
                  <div key={b.id} className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-white">{b.name}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-amber-400" />
                        <span>Due {b.dueDate}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-white">₹{b.amount.toLocaleString()}</p>
                      <button
                        onClick={() => payBill(b.id)}
                        className="mt-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] transition-colors"
                      >
                        Pay Now
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Total due this week:</span>
            <span className="font-bold text-white">
              {totalDueThisWeek > 0 ? `₹${totalDueThisWeek.toLocaleString('en-IN')}` : '₹0'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Income vs Expenses Bar Chart */}
        <div className="lg:col-span-8 p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-base text-white">Income vs Expenses</h3>
              <p className="text-xs text-slate-400">Monthly Cashflow Comparisons</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-indigo-400">
                <span className="w-3 h-3 rounded-full bg-indigo-500" /> Income
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-3 h-3 rounded-full bg-rose-500" /> Expenses
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, '']}
                />
                <Bar dataKey="Income" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Category Breakdown Donut — enhanced legend with amounts and % */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-white mb-1">Expense Breakdown</h3>
            <p className="text-xs text-slate-400 mb-4">Category-wise monthly allocation</p>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={categoryPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={72}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                    formatter={(val: any, name: any) => [`₹${Number(val).toLocaleString()} (${Math.round((val/totalPieValue)*100)}%)`, name]}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Legend with amounts + percentages */}
          <div className="space-y-1.5 text-xs pt-2">
            {categoryPieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-400 truncate">{item.name}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-semibold text-slate-200">₹{item.value.toLocaleString('en-IN')}</span>
                  <span className="text-slate-500 text-[10px]">{Math.round((item.value / totalPieValue) * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Savings Growth Trend Chart — was defined but never rendered */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-base text-white">Savings Growth Trend</h3>
            <p className="text-xs text-slate-400">Cumulative balance trajectory over 6 months</p>
          </div>
          <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            +₹27,450 since Apr
          </span>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={savingsTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Total Savings']}
              />
              <Area
                type="monotone"
                dataKey="savings"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#savingsGrad)"
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: '#10b981' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Connected Financial Insights Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-lg text-white">Finova AI Connected Insights</h3>
          </div>
          <span className="text-xs font-semibold text-slate-400">Generated from live telemetry</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {insights.map((item) => (
            <div 
              key={item.id}
              className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-xl flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                    item.severity === 'critical' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                    item.severity === 'warning' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                    'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                  }`}>
                    {item.severity}
                  </span>
                  <span className="text-[10px] text-slate-500">Live Alert</span>
                </div>
                <h4 className="font-bold text-sm text-white">{item.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{item.message}</p>
              </div>

              <button
                onClick={() => setCurrentTab(item.actionTab)}
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-400 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>{item.actionText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
