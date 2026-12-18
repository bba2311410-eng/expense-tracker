import React from 'react';
import {
  BarChart3,
  LayoutDashboard,
  ListOrdered,
  PiggyBank,
  Plus,
  Wallet,
} from 'lucide-react';
import { AppView } from '../types/expense';

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onAddExpense: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Expense History', icon: ListOrdered },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'budget', label: 'Budget & Data', icon: PiggyBank },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  onAddExpense,
}) => {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F294A] text-white">
            <Wallet className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#0F294A] whitespace-nowrap">
            RupeeTrack
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#0F294A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={onAddExpense}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173B68] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Add Expense</span>
          </button>
          <p className="mt-3 text-center text-[11px] text-slate-500">
            Currency: Pakistani Rupees (PKR)
          </p>
        </div>
      </aside>

      {/* Mobile Top Header & Navigation */}
      <div className="md:hidden border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0F294A] text-white">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0F294A] whitespace-nowrap">
              RupeeTrack
            </span>
          </div>
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173B68] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Expense</span>
          </button>
        </div>

        <nav
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0F294A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
};
