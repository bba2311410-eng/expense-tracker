import React from 'react';
import { X } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types/expense';
import { ExpenseForm } from './ExpenseForm';

interface ExpenseFormModalProps {
  isOpen: boolean;
  editingExpense: Expense | null;
  onClose: () => void;
  onSave: (data: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    description: string;
  }) => void;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  isOpen,
  editingExpense,
  onClose,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="expense-modal-title" className="text-lg font-semibold text-[#0F294A]">
            {editingExpense ? 'Edit Expense' : 'Record New Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          <ExpenseForm
            initialExpense={editingExpense}
            onSubmit={(data) => {
              onSave(data);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
};
