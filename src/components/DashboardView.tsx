import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  Pencil,
  Receipt,
  Sparkles,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { AppView, CATEGORY_COLORS, Expense, ExpenseCategory } from '../types/expense';
import {
  calculateBudgetUsagePercentage,
  calculateCategoryBreakdown,
  calculateMonthlyExpenses,
  calculateRemainingBudget,
  calculateTotalExpenses,
  exportExpensesToCSV,
  formatMonthLabel,
  formatPKR,
  formatReadableDate,
  getBudgetAlertInfo,
  getMonthlyExpensesList,
  getYearlyMonthlyBarData,
} from '../utils/finance';
import { CategoryPieChart, MonthlyBarChart } from './Charts';
import { ExpenseForm } from './ExpenseForm';

interface DashboardViewProps {
  expenses: Expense[];
  monthlyBudget: number;
  selectedYearMonth: string;
  onChangeYearMonth: (ym: string) => void;
  onAddExpense: (data: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    description: string;
  }) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onNavigate: (view: AppView, categoryFilter?: ExpenseCategory) => void;
  onLoadExampleData: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  expenses,
  monthlyBudget,
  selectedYearMonth,
  onChangeYearMonth,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onNavigate,
  onLoadExampleData,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Formula A: Total Expenses = SUM(All Expense Amounts)
  const totalExpensesAllTime = calculateTotalExpenses(expenses);

  // Formula E: Monthly Expenses = SUM(Expenses within selected calendar month & year)
  const selectedMonthExpensesList = getMonthlyExpensesList(expenses, selectedYearMonth);
  const monthlyExpenses = calculateMonthlyExpenses(expenses, selectedYearMonth);

  // Formula B: Remaining Budget = Monthly Budget - Monthly Expenses
  const remainingBudget = calculateRemainingBudget(monthlyBudget, monthlyExpenses);

  // Formula G & H: Budget Usage Percentage & Alert Conditions
  const usagePercentage = calculateBudgetUsagePercentage(monthlyExpenses, monthlyBudget);
  const alertInfo = getBudgetAlertInfo(monthlyExpenses, monthlyBudget);

  // Formula F: Category breakdown for selected month
  const categoryBreakdown = calculateCategoryBreakdown(selectedMonthExpensesList);

  // Yearly bar chart data for the selected month's year
  const selectedYear = Number(selectedYearMonth.split('-')[0]) || new Date().getFullYear();
  const yearlyBarData = getYearlyMonthlyBarData(expenses, selectedYear);

  // Recent transactions sorted newest date first
  const recentExpenses = [...expenses]
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 6);

  const alertStyles = {
    normal: {
      container: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      icon: CheckCircle2,
      iconColor: 'text-[#16A34A]',
      barColor: 'bg-[#16A34A]',
      remainingText: 'text-[#16A34A]',
    },
    warning: {
      container: 'border-amber-200 bg-amber-50 text-amber-900',
      icon: AlertTriangle,
      iconColor: 'text-[#D97706]',
      barColor: 'bg-[#D97706]',
      remainingText: 'text-[#D97706]',
    },
    overspending: {
      container: 'border-red-200 bg-red-50 text-red-900',
      icon: AlertOctagon,
      iconColor: 'text-[#DC2626]',
      barColor: 'bg-[#DC2626]',
      remainingText: 'text-[#DC2626]',
    },
    unset: {
      container: 'border-slate-200 bg-slate-100 text-slate-800',
      icon: Info,
      iconColor: 'text-slate-600',
      barColor: 'bg-slate-400',
      remainingText: 'text-slate-700',
    },
  }[alertInfo.level];

  const AlertIcon = alertStyles.icon;

  return (
    <div className="space-y-6">
      {/* Budget Alert Banner + Progress Bar */}
      <section
        aria-label="Budget status alert"
        className={`rounded-xl border p-4 sm:p-5 ${alertStyles.container}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertIcon className={`h-5 w-5 shrink-0 mt-0.5 ${alertStyles.iconColor}`} />
            <div>
              <h2 className="text-sm font-semibold">{alertInfo.title}</h2>
              <p className="mt-0.5 text-xs sm:text-sm opacity-90">{alertInfo.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm font-mono font-semibold tabular-nums">
              {usagePercentage.toFixed(1)}% used
            </span>
            <button
              type="button"
              onClick={() => onNavigate('budget')}
              className="rounded-lg border border-current/20 bg-white/80 px-3 py-1.5 text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Adjust Budget
            </button>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-white/80 border border-black/5">
          <div
            className={`h-full transition-all duration-200 ${alertStyles.barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, usagePercentage))}%` }}
          />
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section
        aria-label="Financial overview cards"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Expenses
            </span>
            <TrendingDown className="h-4 w-4 text-[#0F294A]" />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
            {formatPKR(totalExpensesAllTime)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {formatMonthLabel(selectedYearMonth)}: {formatPKR(monthlyExpenses)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Monthly Budget
            </span>
            <Wallet className="h-4 w-4 text-[#0F294A]" />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
            {formatPKR(monthlyBudget)}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="mt-1.5 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            Update monthly limit
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Remaining Budget
            </span>
            <CreditCard className={`h-4 w-4 ${alertStyles.iconColor}`} />
          </div>
          <p
            className={`mt-3 text-2xl font-bold font-mono tabular-nums ${alertStyles.remainingText}`}
          >
            {formatPKR(remainingBudget)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {remainingBudget >= 0
              ? `Available for ${formatMonthLabel(selectedYearMonth)}`
              : 'Budget exceeded this month'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Transactions
            </span>
            <Receipt className="h-4 w-4 text-[#0F294A]" />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
            {expenses.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {selectedMonthExpensesList.length} in {formatMonthLabel(selectedYearMonth)}
          </p>
        </div>
      </section>

      {/* Quick Add Expense + Category Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">Quick Add Expense</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Record a daily transaction in Pakistani Rupees
                </p>
              </div>
              {expenses.length === 0 && (
                <button
                  type="button"
                  onClick={onLoadExampleData}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-[#0F294A] hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Load Example</span>
                </button>
              )}
            </div>
            <ExpenseForm onSubmit={onAddExpense} compact />
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">
                Category Analysis — {formatMonthLabel(selectedYearMonth)}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hover or click a category to inspect or filter transactions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F294A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Detailed Reports</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <CategoryPieChart
            data={categoryBreakdown}
            totalAmount={monthlyExpenses}
            onSelectCategory={(category) => onNavigate('transactions', category)}
          />
        </section>
      </div>

      {/* Monthly Spending Bar Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F294A]">
              Monthly Spending Overview ({selectedYear})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare month-by-month spending against your {formatPKR(monthlyBudget)} monthly budget
            </p>
          </div>
        </div>
        <MonthlyBarChart
          data={yearlyBarData}
          monthlyBudget={monthlyBudget}
          selectedYearMonth={selectedYearMonth}
          onSelectMonth={onChangeYearMonth}
        />
      </section>

      {/* Recent Transactions Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0F294A]">Recent Expenses</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest recorded transactions across all dates
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {expenses.length > 0 && (
              <button
                type="button"
                onClick={() => exportExpensesToCSV(expenses)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F294A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Full History ({expenses.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#0F294A]">No expenses recorded yet</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Use the Quick Add Expense form above to record your first expense, or load the
              student example dataset (Food Rs. 500, Transport Rs. 300, Shopping Rs. 1,200,
              Education Rs. 1,000).
            </p>
            <button
              type="button"
              onClick={onLoadExampleData}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B68] transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load Example Dataset (Rs. 3,000)</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatReadableDate(expense.date)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-[#0F294A]">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: CATEGORY_COLORS[expense.category] }}
                          aria-hidden="true"
                        />
                        {expense.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                      {expense.description || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F294A] whitespace-nowrap">
                      {formatPKR(expense.amount)}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      {confirmDeleteId === expense.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteExpense(expense.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded px-2 py-1 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-2 py-1 text-xs font-medium text-slate-600 border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditExpense(expense)}
                            aria-label={`Edit ${expense.category} expense`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F294A] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(expense.id)}
                            aria-label={`Delete ${expense.category} expense`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-[#DC2626] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
