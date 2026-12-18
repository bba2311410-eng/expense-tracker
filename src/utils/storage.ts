import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from '../types/expense';

const EXPENSES_STORAGE_KEY = 'rupeetrack_expenses_v1';
const BUDGET_STORAGE_KEY = 'rupeetrack_monthly_budget_v1';
const DEFAULT_MONTHLY_BUDGET = 20000;

function isValidExpense(item: unknown): item is Expense {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.amount === 'number' &&
    Number.isFinite(candidate.amount) &&
    candidate.amount > 0 &&
    typeof candidate.category === 'string' &&
    EXPENSE_CATEGORIES.includes(candidate.category as ExpenseCategory) &&
    typeof candidate.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    typeof candidate.description === 'string'
  );
}

export function loadExpensesFromStorage(): Expense[] {
  try {
    const raw = window.localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidExpense);
  } catch {
    return [];
  }
}

export function saveExpensesToStorage(expenses: Expense[]): void {
  try {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadBudgetFromStorage(): number {
  try {
    const raw = window.localStorage.getItem(BUDGET_STORAGE_KEY);
    if (!raw) return DEFAULT_MONTHLY_BUDGET;
    const parsed = Number(JSON.parse(raw));
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return DEFAULT_MONTHLY_BUDGET;
  } catch {
    return DEFAULT_MONTHLY_BUDGET;
  }
}

export function saveBudgetToStorage(monthlyBudget: number): void {
  try {
    window.localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(monthlyBudget));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
