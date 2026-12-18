import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pencil, Trash2 } from 'lucide-react';
import { CATEGORY_COLORS, Expense } from '../types/expense';
import {
  calculateBudgetUsagePercentage,
  calculateCategoryBreakdown,
  calculateDailyExpenses,
  calculateMonthlyExpenses,
  calculateRemainingBudget,
  exportExpensesToCSV,
  formatMonthLabel,
  formatPKR,
  formatReadableDate,
  getBudgetAlertInfo,
  getLocalTodayISO,
  getMonthlyExpensesList,
  getWeekRangeSummary,
  getYearlyMonthlyBarData,
  parseLocalDate,
  toLocalDateISO,
} from '../utils/finance';
import { CategoryPieChart, MonthlyBarChart } from './Charts';

interface ReportsViewProps {
  expenses: Expense[];
  monthlyBudget: number;
  selectedYearMonth: string;
  onChangeYearMonth: (ym: string) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

type ReportTab = 'daily' | 'weekly' | 'monthly';

export const ReportsView: React.FC<ReportsViewProps> = ({
  expenses,
  monthlyBudget,
  selectedYearMonth,
  onChangeYearMonth,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(getLocalTodayISO());
  const [weekAnchorDate, setWeekAnchorDate] = useState<string>(getLocalTodayISO());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Daily calculations
  const dailyExpensesList = useMemo(
    () =>
      expenses
        .filter((e) => e.date === selectedDate)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [expenses, selectedDate]
  );
  const dailyTotal = useMemo(
    () => calculateDailyExpenses(expenses, selectedDate),
    [expenses, selectedDate]
  );
  const dailyCategoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(dailyExpensesList),
    [dailyExpensesList]
  );

  // Weekly calculations (Monday to Sunday)
  const weekSummary = useMemo(
    () => getWeekRangeSummary(expenses, weekAnchorDate),
    [expenses, weekAnchorDate]
  );
  const weekExpensesList = useMemo(
    () =>
      expenses
        .filter(
          (e) => e.date >= weekSummary.startISO && e.date <= weekSummary.endISO
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, weekSummary]
  );
  const maxWeekDayAmount = Math.max(...weekSummary.days.map((d) => d.amount), 1);

  const shiftWeek = (deltaDays: number) => {
    const parsed = parseLocalDate(weekAnchorDate) ?? new Date();
    const shifted = new Date(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate() + deltaDays
    );
    setWeekAnchorDate(toLocalDateISO(shifted));
  };

  // Monthly calculations
  const monthlyList = useMemo(
    () => getMonthlyExpensesList(expenses, selectedYearMonth),
    [expenses, selectedYearMonth]
  );
  const monthlyTotal = useMemo(
    () => calculateMonthlyExpenses(expenses, selectedYearMonth),
    [expenses, selectedYearMonth]
  );
  const remainingBudget = calculateRemainingBudget(monthlyBudget, monthlyTotal);
  const usagePct = calculateBudgetUsagePercentage(monthlyTotal, monthlyBudget);
  const alertInfo = getBudgetAlertInfo(monthlyTotal, monthlyBudget);
  const monthlyCategoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(monthlyList),
    [monthlyList]
  );
  const selectedYear = Number(selectedYearMonth.split('-')[0]) || new Date().getFullYear();
  const yearlyBarData = useMemo(
    () => getYearlyMonthlyBarData(expenses, selectedYear),
    [expenses, selectedYear]
  );

  const renderTransactionsTable = (list: Expense[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <div className="px-6 py-10 text-center text-xs text-slate-500">
          {emptyMessage}
        </div>
      );
    }

    return (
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
            {list.map((exp) => (
              <tr key={exp.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                  {formatReadableDate(exp.date)}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#0F294A]">
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[exp.category] }}
                      aria-hidden="true"
                    />
                    {exp.category}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-700 max-w-sm truncate">
                  {exp.description || <span className="text-slate-400">—</span>}
                </td>
                <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F294A] whitespace-nowrap">
                  {formatPKR(exp.amount)}
                </td>
                <td className="py-3 px-6 text-right whitespace-nowrap">
                  {confirmDeleteId === exp.id ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteExpense(exp.id);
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
                        onClick={() => onEditExpense(exp)}
                        aria-label={`Edit ${exp.category} expense`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F294A] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(exp.id)}
                        aria-label={`Delete ${exp.category} expense`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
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
    );
  };

  return (
    <div className="space-y-6">
      {/* Report Period Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
          role="tablist"
          aria-label="Report timeframe"
        >
          {(
            [
              { id: 'daily', label: 'Daily Summary' },
              { id: 'weekly', label: 'Weekly Summary' },
              { id: 'monthly', label: 'Monthly & Category Summary' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0F294A] text-white'
                  : 'text-slate-600 hover:text-[#0F294A] hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (activeTab === 'daily') {
              exportExpensesToCSV(dailyExpensesList, `rupeetrack-daily-${selectedDate}`);
            } else if (activeTab === 'weekly') {
              exportExpensesToCSV(
                weekExpensesList,
                `rupeetrack-weekly-${weekSummary.startISO}`
              );
            } else {
              exportExpensesToCSV(monthlyList, `rupeetrack-monthly-${selectedYearMonth}`);
            }
          }}
          disabled={
            (activeTab === 'daily' && dailyExpensesList.length === 0) ||
            (activeTab === 'weekly' && weekExpensesList.length === 0) ||
            (activeTab === 'monthly' && monthlyList.length === 0)
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download Report (CSV)</span>
        </button>
      </div>

      {/* DAILY SUMMARY */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">
                  Daily Spending — {formatReadableDate(selectedDate)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sum of all expenses recorded on the selected date
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="daily-date-picker" className="text-xs font-semibold text-slate-600">
                  Select Date:
                </label>
                <input
                  id="daily-date-picker"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Daily Total Spent
                </span>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {formatPKR(dailyTotal)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Daily Transactions
                </span>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {dailyExpensesList.length}
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-bold text-[#0F294A] mb-4">
                Daily Category Breakdown
              </h3>
              <CategoryPieChart data={dailyCategoryBreakdown} totalAmount={dailyTotal} />
            </section>

            <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Transactions on {formatReadableDate(selectedDate)}
                </h3>
              </div>
              {renderTransactionsTable(
                dailyExpensesList,
                `No expenses recorded on ${formatReadableDate(selectedDate)}.`
              )}
            </section>
          </div>
        </div>
      )}

      {/* WEEKLY SUMMARY (MONDAY TO SUNDAY) */}
      {activeTab === 'weekly' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">
                  Weekly Summary (Monday – Sunday)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {weekSummary.label}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftWeek(-7)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev Week</span>
                </button>
                <input
                  type="date"
                  value={weekAnchorDate}
                  onChange={(e) => e.target.value && setWeekAnchorDate(e.target.value)}
                  aria-label="Pick a date within the week"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono tabular-nums text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => shiftWeek(7)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Next Week</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Weekly Total (Mon – Sun)
                </span>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {formatPKR(weekSummary.total)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Weekly Transactions
                </span>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {weekSummary.count}
                </p>
              </div>
            </div>

            {/* 7-day Monday to Sunday Breakdown Bars */}
            <div className="mt-6 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Day-by-Day Spending (Mon to Sun)
              </h3>
              <div className="space-y-2">
                {weekSummary.days.map((day) => {
                  const widthPct =
                    day.amount > 0 ? Math.max(2, (day.amount / maxWeekDayAmount) * 100) : 0;
                  return (
                    <div
                      key={day.dateISO}
                      className="grid grid-cols-12 items-center gap-3 text-xs"
                    >
                      <div className="col-span-3 sm:col-span-2 font-medium text-[#0F294A] whitespace-nowrap">
                        {day.dayName}{' '}
                        <span className="text-slate-400 font-mono">{day.shortDate}</span>
                      </div>
                      <div className="col-span-6 sm:col-span-7 h-5 rounded bg-slate-100 overflow-hidden">
                        {widthPct > 0 && (
                          <div
                            className="h-full bg-[#0F294A] rounded"
                            style={{ width: `${widthPct}%` }}
                          />
                        )}
                      </div>
                      <div className="col-span-3 text-right font-mono font-semibold tabular-nums text-[#0F294A]">
                        {formatPKR(day.amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-sm font-bold text-[#0F294A]">
                Transactions in Selected Week
              </h3>
            </div>
            {renderTransactionsTable(
              weekExpensesList,
              'No expenses recorded during this Monday–Sunday week.'
            )}
          </section>
        </div>
      )}

      {/* MONTHLY & CATEGORY SUMMARY */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">
                  Monthly Summary — {formatMonthLabel(selectedYearMonth)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {alertInfo.title}: {alertInfo.message}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="monthly-report-picker"
                  className="text-xs font-semibold text-slate-600"
                >
                  Select Month:
                </label>
                <input
                  id="monthly-report-picker"
                  type="month"
                  value={selectedYearMonth}
                  onChange={(e) => e.target.value && onChangeYearMonth(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Monthly Expenses
                </span>
                <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {formatPKR(monthlyTotal)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Monthly Budget
                </span>
                <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {formatPKR(monthlyBudget)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Remaining Budget
                </span>
                <p
                  className={`mt-2 text-xl font-bold font-mono tabular-nums ${
                    alertInfo.level === 'overspending'
                      ? 'text-[#DC2626]'
                      : alertInfo.level === 'warning'
                      ? 'text-[#D97706]'
                      : 'text-[#16A34A]'
                  }`}
                >
                  {formatPKR(remainingBudget)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Budget Usage
                </span>
                <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#0F294A]">
                  {usagePct.toFixed(1)}%
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-bold text-[#0F294A] mb-4">
                Category Distribution ({formatMonthLabel(selectedYearMonth)})
              </h3>
              <CategoryPieChart
                data={monthlyCategoryBreakdown}
                totalAmount={monthlyTotal}
              />
            </section>

            <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Category-Wise Spending Table
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-6">Category</th>
                      <th className="py-3 px-4 text-right">Count</th>
                      <th className="py-3 px-4 text-right">Share</th>
                      <th className="py-3 px-6 text-right">Total (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {monthlyCategoryBreakdown.map((item) => (
                      <tr key={item.category} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#0F294A]">
                            <span
                              className="h-2.5 w-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                          {item.count}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                          {item.percentage.toFixed(1)}%
                        </td>
                        <td className="py-3 px-6 text-right font-mono font-semibold tabular-nums text-[#0F294A]">
                          {formatPKR(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-[#0F294A] mb-4">
              {selectedYear} Monthly Comparison
            </h3>
            <MonthlyBarChart
              data={yearlyBarData}
              monthlyBudget={monthlyBudget}
              selectedYearMonth={selectedYearMonth}
              onSelectMonth={onChangeYearMonth}
            />
          </section>
        </div>
      )}
    </div>
  );
};
