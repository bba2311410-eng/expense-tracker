import React, { useEffect, useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  ExpenseFormValues,
} from '../types/expense';
import {
  ExpenseValidationErrors,
  getLocalTodayISO,
  validateExpenseForm,
} from '../utils/finance';

interface ExpenseFormProps {
  initialExpense?: Expense | null;
  submitLabel?: string;
  onSubmit: (data: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    description: string;
  }) => void;
  onCancel?: () => void;
  compact?: boolean;
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  initialExpense,
  submitLabel,
  onSubmit,
  onCancel,
  compact = false,
}) => {
  const [values, setValues] = useState<ExpenseFormValues>({
    amount: initialExpense ? String(initialExpense.amount) : '',
    category: initialExpense?.category ?? 'Food',
    date: initialExpense?.date ?? getLocalTodayISO(),
    description: initialExpense?.description ?? '',
  });
  const [errors, setErrors] = useState<ExpenseValidationErrors>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialExpense) {
      setValues({
        amount: String(initialExpense.amount),
        category: initialExpense.category,
        date: initialExpense.date,
        description: initialExpense.description,
      });
      setErrors({});
    }
  }, [initialExpense]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateExpenseForm(values);

    if (!result.valid) {
      setErrors(result.errors);
      setSubmittedNotice(null);
      return;
    }

    onSubmit({
      amount: Math.round(result.parsedAmount * 100) / 100,
      category: values.category,
      date: values.date,
      description: values.description.trim(),
    });

    setErrors({});
    if (!initialExpense) {
      setValues((prev) => ({
        amount: '',
        category: prev.category,
        date: prev.date,
        description: '',
      }));
      setSubmittedNotice('Expense recorded.');
      setTimeout(() => setSubmittedNotice(null), 2500);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className={compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5' : 'space-y-4'}>
        <div>
          <label
            htmlFor="expense-amount"
            className="block text-xs font-semibold text-[#0F294A] mb-1.5"
          >
            Amount (PKR) <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-mono font-medium text-slate-500">
              Rs.
            </span>
            <input
              id="expense-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0.01"
              placeholder="500"
              value={values.amount}
              onChange={(e) => {
                setValues({ ...values, amount: e.target.value });
                if (errors.amount) setErrors({ ...errors, amount: undefined });
              }}
              className={`w-full rounded-lg border bg-white pl-10 pr-3 py-2 text-sm font-mono tabular-nums text-[#0F294A] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.amount
                  ? 'border-red-500 focus:ring-red-200'
                  : 'border-slate-300 focus:border-[#0F294A] focus:ring-[#0F294A]/15'
              }`}
              required
            />
          </div>
          {errors.amount && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.amount}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="expense-category"
            className="block text-xs font-semibold text-[#0F294A] mb-1.5"
          >
            Category <span className="text-red-600">*</span>
          </label>
          <select
            id="expense-category"
            value={values.category}
            onChange={(e) => {
              setValues({ ...values, category: e.target.value as ExpenseCategory });
              if (errors.category) setErrors({ ...errors, category: undefined });
            }}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#0F294A] focus:outline-none focus:ring-2 ${
              errors.category
                ? 'border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-[#0F294A] focus:ring-[#0F294A]/15'
            }`}
            required
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.category}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="expense-date"
            className="block text-xs font-semibold text-[#0F294A] mb-1.5"
          >
            Date <span className="text-red-600">*</span>
          </label>
          <input
            id="expense-date"
            type="date"
            value={values.date}
            onChange={(e) => {
              setValues({ ...values, date: e.target.value });
              if (errors.date) setErrors({ ...errors, date: undefined });
            }}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#0F294A] focus:outline-none focus:ring-2 ${
              errors.date
                ? 'border-red-500 focus:ring-red-200'
                : 'border-slate-300 focus:border-[#0F294A] focus:ring-[#0F294A]/15'
            }`}
            required
          />
          {errors.date && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.date}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="expense-description"
            className="block text-xs font-semibold text-[#0F294A] mb-1.5"
          >
            Description <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            id="expense-description"
            type="text"
            maxLength={120}
            placeholder="e.g., Lunch, bus fare, electricity bill"
            value={values.description}
            onChange={(e) => setValues({ ...values, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F294A] placeholder:text-slate-400 focus:border-[#0F294A] focus:outline-none focus:ring-2 focus:ring-[#0F294A]/15"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="min-h-[20px]">
          {submittedNotice && (
            <span className="text-xs font-medium text-[#16A34A]">{submittedNotice}</span>
          )}
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#173B68] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitLabel ?? (initialExpense ? 'Save Changes' : 'Add Expense')}
          </button>
        </div>
      </div>
    </form>
  );
};
