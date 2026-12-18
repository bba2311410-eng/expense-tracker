import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
} from '../types/expense';
import {
  exportExpensesToCSV,
  formatMonthLabel,
  formatPKR,
  formatReadableDate,
} from '../utils/finance';

interface TransactionsViewProps {
  expenses: Expense[];
  initialCategoryFilter?: ExpenseCategory | 'ALL';
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  expenses,
  initialCategoryFilter = 'ALL',
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'ALL'>(
    initialCategoryFilter
  );
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const months = Array.from(new Set(expenses.map((e) => e.date.slice(0, 7))));
    return months.sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((exp) => {
        if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) return false;
        if (monthFilter !== 'ALL' && !exp.date.startsWith(monthFilter)) return false;
        if (q) {
          const matchesDesc = exp.description.toLowerCase().includes(q);
          const matchesCat = exp.category.toLowerCase().includes(q);
          const matchesAmount = String(exp.amount).includes(q);
          const matchesDate = exp.date.includes(q);
          if (!matchesDesc && !matchesCat && !matchesAmount && !matchesDate) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-asc':
            return a.date !== b.date
              ? a.date.localeCompare(b.date)
              : a.createdAt.localeCompare(b.createdAt);
          case 'amount-desc':
            return b.amount - a.amount;
          case 'amount-asc':
            return a.amount - b.amount;
          case 'date-desc':
          default:
            return a.date !== b.date
              ? b.date.localeCompare(a.date)
              : b.createdAt.localeCompare(a.createdAt);
        }
      });
  }, [expenses, searchQuery, categoryFilter, monthFilter, sortBy]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search description, category, amount..."
              aria-label="Search expenses"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-[#0F294A] placeholder:text-slate-400 focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/15"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'ALL')}
            aria-label="Filter by category"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/15"
          >
            <option value="ALL">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/15"
          >
            <option value="ALL">All Months</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort expenses"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A] focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/15"
          >
            <option value="date-desc">Newest Date First</option>
            <option value="date-asc">Oldest Date First</option>
            <option value="amount-desc">Highest Amount First</option>
            <option value="amount-asc">Lowest Amount First</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>
              Showing <strong className="text-[#0F294A]">{filteredExpenses.length}</strong> of{' '}
              {expenses.length} transactions
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Filtered Total:{' '}
              <strong className="text-[#0F294A]">{formatPKR(filteredTotal)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {(searchQuery || categoryFilter !== 'ALL' || monthFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setMonthFilter('ALL');
                }}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => exportExpensesToCSV(filteredExpenses)}
              disabled={filteredExpenses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>
      </section>

      {/* Transactions Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredExpenses.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[#0F294A]">
              {expenses.length === 0
                ? 'No transactions recorded yet'
                : 'No expenses match your current filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {expenses.length === 0
                ? 'Add your first expense to start tracking your spending.'
                : 'Try clearing the search query or selecting a different category or month.'}
            </p>
            {expenses.length === 0 && (
              <button
                type="button"
                onClick={onAddExpense}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B68] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Expense</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount (PKR)</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExpenses.map((expense) => (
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
                    <td className="py-3 px-4 text-slate-700 max-w-md">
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
                            className="rounded px-2.5 py-1 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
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
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F294A] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(expense.id)}
                            aria-label={`Delete ${expense.category} expense`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#DC2626] hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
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
