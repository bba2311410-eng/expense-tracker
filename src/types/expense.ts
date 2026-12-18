export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Education',
  'Entertainment',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD (local date)
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseFormValues {
  amount: string;
  category: ExpenseCategory;
  date: string;
  description: string;
}

export type AppView = 'dashboard' | 'transactions' | 'reports' | 'budget';

export type BudgetAlertLevel = 'normal' | 'warning' | 'overspending' | 'unset';

export interface BudgetAlertInfo {
  level: BudgetAlertLevel;
  percentage: number;
  title: string;
  message: string;
}

export interface CategorySummaryItem {
  category: ExpenseCategory;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Food: '#0F294A',
  Transport: '#2563EB',
  Shopping: '#0D9488',
  Bills: '#D97706',
  Education: '#16A34A',
  Entertainment: '#7C3AED',
  Other: '#64748B',
};
