import {
  BudgetAlertInfo,
  CATEGORY_COLORS,
  CategorySummaryItem,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFormValues,
} from '../types/expense';

export function padTwo(num: number): string {
  return String(num).padStart(2, '0');
}

export function getLocalTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}-${padTwo(now.getDate())}`;
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${padTwo(now.getMonth() + 1)}`;
}

export function parseLocalDate(dateISO: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
    return null;
  }
  const [y, m, d] = dateISO.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

export function toLocalDateISO(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

export function formatReadableDate(dateISO: string): string {
  const date = parseLocalDate(dateISO);
  if (!date) return dateISO;
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthLabel(yearMonth: string): string {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth;
  const [y, m] = yearMonth.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatPKR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeAmount < 0;
  const absAmount = Math.abs(safeAmount);
  const hasDecimals = Math.round(absAmount * 100) % 100 !== 0;

  const formatted = absAmount.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });

  return isNegative ? `-Rs. ${formatted}` : `Rs. ${formatted}`;
}

/**
 * Formula A: Total Expenses = SUM(All Expense Amounts)
 */
export function calculateTotalExpenses(expenses: Expense[]): number {
  return expenses.reduce((sum, exp) => sum + exp.amount, 0);
}

/**
 * Formula B: Remaining Budget = Monthly Budget - Monthly Expenses
 */
export function calculateRemainingBudget(
  monthlyBudget: number,
  monthlyExpenses: number
): number {
  return monthlyBudget - monthlyExpenses;
}

/**
 * Formula C: Daily Expenses = SUM(Expenses recorded on the selected date)
 */
export function calculateDailyExpenses(expenses: Expense[], dateISO: string): number {
  return expenses
    .filter((exp) => exp.date === dateISO)
    .reduce((sum, exp) => sum + exp.amount, 0);
}

export interface WeekDayBreakdown {
  dateISO: string;
  dayName: string;
  shortDate: string;
  amount: number;
  count: number;
}

export interface WeekRangeSummary {
  startISO: string;
  endISO: string;
  label: string;
  days: WeekDayBreakdown[];
  total: number;
  count: number;
}

/**
 * Formula D: Weekly Expenses = SUM(Expenses recorded between Monday and Sunday of the selected week)
 */
export function getWeekRangeSummary(
  expenses: Expense[],
  anchorDateISO: string
): WeekRangeSummary {
  const anchor = parseLocalDate(anchorDateISO) ?? new Date();
  const dayOfWeek = anchor.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

  const startISO = toLocalDateISO(monday);
  const endISO = toLocalDateISO(sunday);

  const days: WeekDayBreakdown[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const iso = toLocalDateISO(d);
    const dayExpenses = expenses.filter((exp) => exp.date === iso);
    days.push({
      dateISO: iso,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      shortDate: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
      amount: dayExpenses.reduce((s, e) => s + e.amount, 0),
      count: dayExpenses.length,
    });
  }

  const weekExpenses = expenses.filter(
    (exp) => exp.date >= startISO && exp.date <= endISO
  );

  return {
    startISO,
    endISO,
    label: `${formatReadableDate(startISO)} – ${formatReadableDate(endISO)}`,
    days,
    total: weekExpenses.reduce((s, e) => s + e.amount, 0),
    count: weekExpenses.length,
  };
}

/**
 * Formula E: Monthly Expenses = SUM(Expenses recorded within the selected calendar month and year)
 */
export function getMonthlyExpensesList(expenses: Expense[], yearMonth: string): Expense[] {
  return expenses.filter((exp) => exp.date.startsWith(yearMonth));
}

export function calculateMonthlyExpenses(expenses: Expense[], yearMonth: string): number {
  return getMonthlyExpensesList(expenses, yearMonth).reduce(
    (sum, exp) => sum + exp.amount,
    0
  );
}

/**
 * Formula F: Category-wise Expenses = SUM(Expense Amount WHERE Category = Selected Category)
 */
export function calculateCategoryBreakdown(expenses: Expense[]): CategorySummaryItem[] {
  const total = calculateTotalExpenses(expenses);
  return EXPENSE_CATEGORIES.map((category) => {
    const matching = expenses.filter((exp) => exp.category === category);
    const amount = matching.reduce((sum, exp) => sum + exp.amount, 0);
    const percentage = total > 0 ? (amount / total) * 100 : 0;
    return {
      category,
      amount,
      count: matching.length,
      percentage,
      color: CATEGORY_COLORS[category],
    };
  });
}

/**
 * Formula G: Budget Usage Percentage = (Monthly Expenses / Monthly Budget) * 100
 * Guards against division by zero.
 */
export function calculateBudgetUsagePercentage(
  monthlyExpenses: number,
  monthlyBudget: number
): number {
  if (!Number.isFinite(monthlyBudget) || monthlyBudget <= 0) {
    return 0;
  }
  return (monthlyExpenses / monthlyBudget) * 100;
}

/**
 * Formula H: Budget Alert Conditions
 * - Below 80%: Normal status
 * - 80% to below 100%: Warning
 * - 100% or above: Overspending alert
 */
export function getBudgetAlertInfo(
  monthlyExpenses: number,
  monthlyBudget: number
): BudgetAlertInfo {
  if (!Number.isFinite(monthlyBudget) || monthlyBudget <= 0) {
    return {
      level: 'unset',
      percentage: 0,
      title: 'Monthly Budget Not Set',
      message: 'Set a monthly budget greater than Rs. 0 to track your spending progress.',
    };
  }

  const percentage = calculateBudgetUsagePercentage(monthlyExpenses, monthlyBudget);
  const remaining = calculateRemainingBudget(monthlyBudget, monthlyExpenses);

  if (percentage >= 100) {
    const overBy = Math.abs(remaining);
    return {
      level: 'overspending',
      percentage,
      title: 'Overspending Alert',
      message:
        overBy > 0
          ? `You have exceeded your monthly budget by ${formatPKR(overBy)} (${percentage.toFixed(1)}% used).`
          : `You have reached 100% of your monthly budget (${formatPKR(monthlyBudget)}).`,
    };
  }

  if (percentage >= 80) {
    return {
      level: 'warning',
      percentage,
      title: 'Budget Warning',
      message: `You have used ${percentage.toFixed(1)}% of your monthly budget. Only ${formatPKR(remaining)} remaining.`,
    };
  }

  return {
    level: 'normal',
    percentage,
    title: 'Normal Spending Status',
    message: `You have used ${percentage.toFixed(1)}% of your monthly budget with ${formatPKR(remaining)} remaining.`,
  };
}

export interface MonthlyBarDatum {
  yearMonth: string;
  shortLabel: string;
  fullLabel: string;
  amount: number;
  count: number;
}

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function getYearlyMonthlyBarData(
  expenses: Expense[],
  year: number
): MonthlyBarDatum[] {
  return MONTH_SHORT_NAMES.map((shortLabel, index) => {
    const monthStr = padTwo(index + 1);
    const yearMonth = `${year}-${monthStr}`;
    const matching = getMonthlyExpensesList(expenses, yearMonth);
    return {
      yearMonth,
      shortLabel,
      fullLabel: `${shortLabel} ${year}`,
      amount: matching.reduce((s, e) => s + e.amount, 0),
      count: matching.length,
    };
  });
}

export interface ExpenseValidationErrors {
  amount?: string;
  category?: string;
  date?: string;
}

/**
 * Formula I: Validation Rules
 * - Expense amount must be greater than zero
 * - Amount must contain a valid number
 * - Category, amount and date are compulsory
 */
export function validateExpenseForm(values: ExpenseFormValues): {
  valid: boolean;
  errors: ExpenseValidationErrors;
  parsedAmount: number;
} {
  const errors: ExpenseValidationErrors = {};
  const trimmedAmount = values.amount.trim();
  const parsedAmount = Number(trimmedAmount);

  if (!trimmedAmount) {
    errors.amount = 'Amount is required.';
  } else if (!Number.isFinite(parsedAmount) || Number.isNaN(parsedAmount)) {
    errors.amount = 'Enter a valid numeric amount.';
  } else if (parsedAmount <= 0) {
    errors.amount = 'Expense amount must be greater than Rs. 0.';
  }

  if (!EXPENSE_CATEGORIES.includes(values.category as ExpenseCategory)) {
    errors.category = 'Please select a valid category.';
  }

  if (!values.date || !parseLocalDate(values.date)) {
    errors.date = 'Please select a valid date.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedAmount,
  };
}

export function getSampleExampleExpenses(dateISO: string): Expense[] {
  const now = new Date().toISOString();
  const samples: Array<{
    category: ExpenseCategory;
    amount: number;
    description: string;
  }> = [
    { category: 'Food', amount: 500, description: 'University cafeteria lunch' },
    { category: 'Transport', amount: 300, description: 'Daily bus & rickshaw commute' },
    { category: 'Shopping', amount: 1200, description: 'Notebooks and stationery supplies' },
    { category: 'Education', amount: 1000, description: 'Course textbook and lab manual' },
  ];

  return samples.map((item, idx) => ({
    id: `sample-${Date.now()}-${idx}`,
    amount: item.amount,
    category: item.category,
    date: dateISO,
    description: item.description,
    createdAt: now,
    updatedAt: now,
  }));
}

export function exportExpensesToCSV(
  expenses: Expense[],
  filenamePrefix = 'rupeetrack-expenses'
): void {
  const headers = ['Date', 'Category', 'Amount (PKR)', 'Description'];
  const rows = expenses.map((exp) => [
    exp.date,
    exp.category,
    String(exp.amount),
    `"${(exp.description || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${getLocalTodayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupJSON(expenses: Expense[], monthlyBudget: number): void {
  const payload = {
    app: 'RupeeTrack',
    currency: 'PKR',
    exportedAt: new Date().toISOString(),
    monthlyBudget,
    expenses,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `rupeetrack-backup-${getLocalTodayISO()}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
