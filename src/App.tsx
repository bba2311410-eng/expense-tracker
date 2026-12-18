import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { AppView, Expense, ExpenseCategory } from './types/expense';
import {
  getCurrentYearMonth,
  getLocalTodayISO,
  getSampleExampleExpenses,
} from './utils/finance';
import {
  loadBudgetFromStorage,
  loadExpensesFromStorage,
  saveBudgetToStorage,
  saveExpensesToStorage,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { ReportsView } from './components/ReportsView';
import { BudgetView } from './components/BudgetView';
import { ExpenseFormModal } from './components/ExpenseFormModal';

const VIEW_TITLES: Record<AppView, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Financial Dashboard',
    subtitle: 'Monitor daily spending, monthly budget usage, and category trends',
  },
  transactions: {
    title: 'Expense History',
    subtitle: 'Search, filter, edit, and manage all recorded PKR transactions',
  },
  reports: {
    title: 'Spending Reports',
    subtitle: 'Inspect daily, weekly (Mon–Sun), and monthly financial summaries',
  },
  budget: {
    title: 'Budget & Data Settings',
    subtitle: 'Configure your monthly PKR budget limit and manage saved records',
  },
};

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>(() => loadExpensesFromStorage());
  const [monthlyBudget, setMonthlyBudget] = useState<number>(() =>
    loadBudgetFromStorage()
  );
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedYearMonth, setSelectedYearMonth] = useState<string>(() =>
    getCurrentYearMonth()
  );
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<
    ExpenseCategory | 'ALL'
  >('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  useEffect(() => {
    saveExpensesToStorage(expenses);
  }, [expenses]);

  useEffect(() => {
    saveBudgetToStorage(monthlyBudget);
  }, [monthlyBudget]);

  const handleAddExpense = (data: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    description: string;
  }) => {
    const now = new Date().toISOString();
    const newExpense: Expense = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount: data.amount,
      category: data.category,
      date: data.date,
      description: data.description,
      createdAt: now,
      updatedAt: now,
    };

    setExpenses((prev) => [newExpense, ...prev]);
    // Automatically switch dashboard month if user logs an expense in a different month
    if (data.date.slice(0, 7) !== selectedYearMonth && activeView === 'dashboard') {
      setSelectedYearMonth(data.date.slice(0, 7));
    }
  };

  const handleUpdateExpense = (
    id: string,
    data: {
      amount: number;
      category: ExpenseCategory;
      date: string;
      description: string;
    }
  ) => {
    const now = new Date().toISOString();
    setExpenses((prev) =>
      prev.map((exp) =>
        exp.id === id
          ? {
              ...exp,
              amount: data.amount,
              category: data.category,
              date: data.date,
              description: data.description,
              updatedAt: now,
            }
          : exp
      )
    );
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  };

  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const handleNavigate = (view: AppView, categoryFilter?: ExpenseCategory) => {
    if (view === 'transactions') {
      setHistoryCategoryFilter(categoryFilter ?? 'ALL');
    }
    setActiveView(view);
  };

  const handleLoadExampleData = () => {
    const today = getLocalTodayISO();
    const sampleExpenses = getSampleExampleExpenses(today);
    setMonthlyBudget(20000);
    setExpenses(sampleExpenses);
    setSelectedYearMonth(today.slice(0, 7));
  };

  const handleClearAllExpenses = () => {
    setExpenses([]);
  };

  const headerInfo = VIEW_TITLES[activeView];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F7FA] text-[#0F294A]">
      <Sidebar
        activeView={activeView}
        onNavigate={(view) => handleNavigate(view)}
        onAddExpense={handleOpenAddModal}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="border-b border-slate-200 bg-white px-4 sm:px-8 py-4">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F294A]">
                {headerInfo.title}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                {headerInfo.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activeView === 'dashboard' && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="dashboard-month-selector"
                    className="sr-only"
                  >
                    Active Month
                  </label>
                  <input
                    id="dashboard-month-selector"
                    type="month"
                    value={selectedYearMonth}
                    onChange={(e) =>
                      e.target.value && setSelectedYearMonth(e.target.value)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-[#0F294A] focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenAddModal}
                className="hidden md:inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B68] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Expense</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-4 sm:px-8 py-6">
          <div className="mx-auto max-w-7xl">
            {activeView === 'dashboard' && (
              <DashboardView
                expenses={expenses}
                monthlyBudget={monthlyBudget}
                selectedYearMonth={selectedYearMonth}
                onChangeYearMonth={setSelectedYearMonth}
                onAddExpense={handleAddExpense}
                onEditExpense={handleOpenEditModal}
                onDeleteExpense={handleDeleteExpense}
                onNavigate={handleNavigate}
                onLoadExampleData={handleLoadExampleData}
              />
            )}

            {activeView === 'transactions' && (
              <TransactionsView
                key={historyCategoryFilter}
                expenses={expenses}
                initialCategoryFilter={historyCategoryFilter}
                onAddExpense={handleOpenAddModal}
                onEditExpense={handleOpenEditModal}
                onDeleteExpense={handleDeleteExpense}
              />
            )}

            {activeView === 'reports' && (
              <ReportsView
                expenses={expenses}
                monthlyBudget={monthlyBudget}
                selectedYearMonth={selectedYearMonth}
                onChangeYearMonth={setSelectedYearMonth}
                onEditExpense={handleOpenEditModal}
                onDeleteExpense={handleDeleteExpense}
              />
            )}

            {activeView === 'budget' && (
              <BudgetView
                expenses={expenses}
                monthlyBudget={monthlyBudget}
                selectedYearMonth={selectedYearMonth}
                onUpdateBudget={setMonthlyBudget}
                onLoadExampleData={handleLoadExampleData}
                onClearAllExpenses={handleClearAllExpenses}
              />
            )}
          </div>
        </main>
      </div>

      <ExpenseFormModal
        isOpen={isModalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={(data) => {
          if (editingExpense) {
            handleUpdateExpense(editingExpense.id, data);
          } else {
            handleAddExpense(data);
          }
        }}
      />
    </div>
  );
}
