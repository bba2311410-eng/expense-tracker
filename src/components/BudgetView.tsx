import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Download,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Expense } from '../types/expense';
import {
  calculateBudgetUsagePercentage,
  calculateMonthlyExpenses,
  calculateRemainingBudget,
  exportBackupJSON,
  exportExpensesToCSV,
  formatMonthLabel,
  formatPKR,
  getBudgetAlertInfo,
} from '../utils/finance';

interface BudgetViewProps {
  expenses: Expense[];
  monthlyBudget: number;
  selectedYearMonth: string;
  onUpdateBudget: (newBudget: number) => void;
  onLoadExampleData: () => void;
  onClearAllExpenses: () => void;
}

const BUDGET_PRESETS = [15000, 20000, 35000, 50000, 100000];

export const BudgetView: React.FC<BudgetViewProps> = ({
  expenses,
  monthlyBudget,
  selectedYearMonth,
  onUpdateBudget,
  onLoadExampleData,
  onClearAllExpenses,
}) => {
  const [budgetInput, setBudgetInput] = useState(String(monthlyBudget));
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setBudgetInput(String(monthlyBudget));
  }, [monthlyBudget]);

  const monthlyExpenses = calculateMonthlyExpenses(expenses, selectedYearMonth);
  const remaining = calculateRemainingBudget(monthlyBudget, monthlyExpenses);
  const usagePct = calculateBudgetUsagePercentage(monthlyExpenses, monthlyBudget);
  const alertInfo = getBudgetAlertInfo(monthlyExpenses, monthlyBudget);

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(budgetInput.trim());
    if (!budgetInput.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setBudgetError('Monthly budget must be a valid number greater than Rs. 0.');
      setSavedNotice(null);
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;
    onUpdateBudget(rounded);
    setBudgetError(null);
    setSavedNotice(`Monthly budget updated to ${formatPKR(rounded)}.`);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Budget Editor */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-[#0F294A]">Monthly Budget Limit</h2>
          <p className="mt-1 text-xs text-slate-500">
            Set your monthly spending cap in Pakistani Rupees. Alerts trigger automatically at
            80% and 100% usage.
          </p>

          <form onSubmit={handleBudgetSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="monthly-budget-input"
                className="block text-xs font-semibold text-[#0F294A] mb-1.5"
              >
                Monthly Budget (PKR)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-mono font-medium text-slate-500">
                  Rs.
                </span>
                <input
                  id="monthly-budget-input"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="any"
                  value={budgetInput}
                  onChange={(e) => {
                    setBudgetInput(e.target.value);
                    if (budgetError) setBudgetError(null);
                  }}
                  className={`w-full rounded-lg border bg-white pl-10 pr-3 py-2.5 text-sm font-mono tabular-nums text-[#0F294A] focus:outline-none focus:ring-2 ${
                    budgetError
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[#0F294A] focus:ring-[#0F294A]/15'
                  }`}
                />
              </div>
              {budgetError && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {budgetError}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500 mb-2">
                Quick Presets
              </span>
              <div className="flex flex-wrap gap-2">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setBudgetInput(String(preset));
                      onUpdateBudget(preset);
                      setBudgetError(null);
                      setSavedNotice(`Monthly budget updated to ${formatPKR(preset)}.`);
                      setTimeout(() => setSavedNotice(null), 3000);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-mono font-medium transition-colors cursor-pointer ${
                      monthlyBudget === preset
                        ? 'border-[#0F294A] bg-[#0F294A] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {formatPKR(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <div className="min-h-[20px]">
                {savedNotice && (
                  <span className="text-xs font-medium text-[#16A34A]">{savedNotice}</span>
                )}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B68] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Save Budget
              </button>
            </div>
          </form>
        </section>

        {/* Budget Thresholds & Current Month Status */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-[#0F294A]">
            Budget Thresholds — {formatMonthLabel(selectedYearMonth)}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Current usage: <strong className="font-mono">{usagePct.toFixed(1)}%</strong> (
            <span className="font-mono">{formatPKR(monthlyExpenses)}</span> of{' '}
            <span className="font-mono">{formatPKR(monthlyBudget)}</span>) · Remaining:{' '}
            <span className="font-mono font-semibold">{formatPKR(remaining)}</span>
          </p>

          <div className="mt-5 space-y-3">
            <div
              className={`flex items-start gap-3 rounded-lg border p-3.5 ${
                alertInfo.level === 'normal'
                  ? 'border-emerald-300 bg-emerald-50'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-[#0F294A]">
                  Below 80% (Less than {formatPKR(monthlyBudget * 0.8)})
                </p>
                <p className="text-slate-600 mt-0.5">
                  Normal status — spending is comfortably within your monthly limit.
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-3 rounded-lg border p-3.5 ${
                alertInfo.level === 'warning'
                  ? 'border-amber-300 bg-amber-50'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-[#0F294A]">
                  80% to below 100% ({formatPKR(monthlyBudget * 0.8)} –{' '}
                  {formatPKR(monthlyBudget - 1)})
                </p>
                <p className="text-slate-600 mt-0.5">
                  Warning status — you are approaching your monthly spending limit.
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-3 rounded-lg border p-3.5 ${
                alertInfo.level === 'overspending'
                  ? 'border-red-300 bg-red-50'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <AlertOctagon className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-[#0F294A]">
                  100% or above ({formatPKR(monthlyBudget)}+)
                </p>
                <p className="text-slate-600 mt-0.5">
                  Overspending alert — budget has been reached or exceeded.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Data Management & Local Storage Tools */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-[#0F294A]">Data Management</h2>
        <p className="mt-1 text-xs text-slate-500">
          All expenses and budget settings are saved automatically in your browser&apos;s Local
          Storage and remain intact across page refreshes.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onLoadExampleData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Load Student Example (Budget Rs. 20,000 / Spent Rs. 3,000)</span>
          </button>

          <button
            type="button"
            onClick={() => exportExpensesToCSV(expenses)}
            disabled={expenses.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Expenses (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => exportBackupJSON(expenses, monthlyBudget)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F294A] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Backup (JSON)</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
              <span className="text-xs font-medium text-red-900">
                Delete all {expenses.length} expenses?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAllExpenses();
                  setConfirmClear(false);
                }}
                className="rounded bg-[#DC2626] px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Yes, Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={expenses.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All Expenses</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
