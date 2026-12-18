import React, { useState } from 'react';
import { CategorySummaryItem, ExpenseCategory } from '../types/expense';
import { MonthlyBarDatum, formatPKR } from '../utils/finance';

interface CategoryPieChartProps {
  data: CategorySummaryItem[];
  totalAmount: number;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x,
    startOuter.y,
    'A',
    outerR,
    outerR,
    0,
    largeArcFlag,
    0,
    endOuter.x,
    endOuter.y,
    'L',
    endInner.x,
    endInner.y,
    'A',
    innerR,
    innerR,
    0,
    largeArcFlag,
    1,
    startInner.x,
    startInner.y,
    'Z',
  ].join(' ');
}

export const CategoryPieChart: React.FC<CategoryPieChartProps> = ({
  data,
  totalAmount,
  onSelectCategory,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<ExpenseCategory | null>(null);

  const activeItems = data.filter((item) => item.amount > 0);
  const hoveredItem = activeItems.find((item) => item.category === hoveredCategory) ?? null;

  if (totalAmount <= 0 || activeItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <svg viewBox="0 0 200 200" className="w-44 h-44 text-slate-200" aria-hidden="true">
          <circle
            cx="100"
            cy="100"
            r="74"
            fill="none"
            stroke="currentColor"
            strokeWidth="26"
          />
        </svg>
        <p className="mt-4 text-sm font-medium text-slate-700">No spending data yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Add an expense to view category breakdown.
        </p>
      </div>
    );
  }

  let cumulativeAngle = 0;
  const slices = activeItems.map((item) => {
    const sliceAngle = (item.amount / totalAmount) * 360;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + sliceAngle;
    cumulativeAngle = endAngle;
    return {
      ...item,
      startAngle,
      endAngle,
      sliceAngle,
    };
  });

  return (
    <div className="flex flex-col lg:flex-row items-center gap-6">
      <div className="relative w-52 h-52 shrink-0">
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full"
          role="img"
          aria-label="Category-wise spending pie chart"
        >
          {slices.map((slice) => {
            const isHovered = hoveredCategory === slice.category;
            const outerR = isHovered ? 92 : 86;
            const innerR = 52;

            if (slice.sliceAngle >= 359.99) {
              return (
                <g
                  key={slice.category}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredCategory(slice.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() => onSelectCategory?.(slice.category)}
                >
                  <circle
                    cx="110"
                    cy="110"
                    r={(outerR + innerR) / 2}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={outerR - innerR}
                  />
                </g>
              );
            }

            const d = describeArcSlice(
              110,
              110,
              outerR,
              innerR,
              slice.startAngle,
              slice.endAngle
            );

            return (
              <path
                key={slice.category}
                d={d}
                fill={slice.color}
                stroke="#FFFFFF"
                strokeWidth="2"
                className="cursor-pointer transition-opacity duration-150"
                style={{
                  opacity: hoveredCategory && !isHovered ? 0.55 : 1,
                }}
                onMouseEnter={() => setHoveredCategory(slice.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() => onSelectCategory?.(slice.category)}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span className="text-[11px] font-medium text-slate-500 truncate max-w-full">
            {hoveredItem ? hoveredItem.category : 'Total Spent'}
          </span>
          <span className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#0F294A]">
            {formatPKR(hoveredItem ? hoveredItem.amount : totalAmount)}
          </span>
          <span className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
            {hoveredItem
              ? `${hoveredItem.percentage.toFixed(1)}%`
              : `${activeItems.length} ${activeItems.length === 1 ? 'category' : 'categories'}`}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {data.map((item) => {
          const isHovered = hoveredCategory === item.category;
          return (
            <button
              key={item.category}
              type="button"
              onMouseEnter={() => item.amount > 0 && setHoveredCategory(item.category)}
              onMouseLeave={() => setHoveredCategory(null)}
              onClick={() => item.amount > 0 && onSelectCategory?.(item.category)}
              className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-md text-left transition-colors ${
                isHovered ? 'bg-slate-100' : 'hover:bg-slate-50'
              } ${item.amount === 0 ? 'opacity-50 cursor-default' : 'cursor-pointer'}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-xs shrink-0"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-slate-700 truncate">
                  {item.category}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs">
                <span className="text-slate-500 w-12 text-right">
                  {item.percentage.toFixed(1)}%
                </span>
                <span className="font-semibold text-[#0F294A] w-24 text-right">
                  {formatPKR(item.amount)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface MonthlyBarChartProps {
  data: MonthlyBarDatum[];
  monthlyBudget: number;
  selectedYearMonth: string;
  onSelectMonth?: (yearMonth: string) => void;
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  data,
  monthlyBudget,
  selectedYearMonth,
  onSelectMonth,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const maxSpend = Math.max(...data.map((d) => d.amount), 0);
  const scaleReference = Math.max(maxSpend, monthlyBudget > 0 ? monthlyBudget : 0, 1000);
  // Round ceiling to a clean nice step
  const rawMax = scaleReference * 1.12;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const niceMax = Math.ceil(rawMax / magnitude) * magnitude;

  const chartHeight = 200;
  const chartWidth = 660;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(niceMax * ratio),
    y: padTop + plotHeight * (1 - ratio),
  }));

  const budgetLineY =
    monthlyBudget > 0 && monthlyBudget <= niceMax
      ? padTop + plotHeight * (1 - monthlyBudget / niceMax)
      : null;

  const hoveredDatum = data.find((d) => d.yearMonth === hoveredMonth) ?? null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 min-h-[24px]">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#0F294A]" aria-hidden="true" />
            <span>Selected Month</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#3B82F6]" aria-hidden="true" />
            <span>Other Months</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#DC2626]" aria-hidden="true" />
            <span>Over Budget</span>
          </span>
        </div>

        <div className="text-xs font-mono tabular-nums text-[#0F294A]">
          {hoveredDatum ? (
            <span>
              {hoveredDatum.fullLabel}: <strong>{formatPKR(hoveredDatum.amount)}</strong> ({hoveredDatum.count}{' '}
              {hoveredDatum.count === 1 ? 'tx' : 'txs'})
            </span>
          ) : (
            <span className="text-slate-500">Hover or click any month bar</span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[500px] h-56"
          role="img"
          aria-label="Monthly spending bar chart"
        >
          {/* Y-axis gridlines and labels */}
          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={chartWidth - padRight}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono tabular-nums"
              >
                {tick.value >= 1000
                  ? `${Math.round(tick.value / 1000)}k`
                  : String(tick.value)}
              </text>
            </g>
          ))}

          {/* Budget threshold dashed line */}
          {budgetLineY !== null && (
            <g>
              <line
                x1={padLeft}
                y1={budgetLineY}
                x2={chartWidth - padRight}
                y2={budgetLineY}
                stroke="#16A34A"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={chartWidth - padRight}
                y={budgetLineY - 5}
                textAnchor="end"
                className="fill-[#16A34A] text-[10px] font-medium font-mono"
              >
                Budget: {formatPKR(monthlyBudget)}
              </text>
            </g>
          )}

          {/* Bars */}
          {data.map((datum, idx) => {
            const slotWidth = plotWidth / data.length;
            const barWidth = Math.min(28, slotWidth * 0.56);
            const barX = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
            const barHeight =
              datum.amount > 0
                ? Math.max(4, (datum.amount / niceMax) * plotHeight)
                : 0;
            const barY = padTop + plotHeight - barHeight;

            const isOverBudget =
              monthlyBudget > 0 && datum.amount >= monthlyBudget;
            const isSelected = datum.yearMonth === selectedYearMonth;
            const isHovered = hoveredMonth === datum.yearMonth;

            let fillColor = '#3B82F6';
            if (isOverBudget) {
              fillColor = '#DC2626';
            } else if (isSelected) {
              fillColor = '#0F294A';
            }

            return (
              <g
                key={datum.yearMonth}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredMonth(datum.yearMonth)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() => onSelectMonth?.(datum.yearMonth)}
              >
                {/* Invisible hover hit area */}
                <rect
                  x={padLeft + idx * slotWidth}
                  y={padTop}
                  width={slotWidth}
                  height={plotHeight + padBottom}
                  fill="transparent"
                />

                {barHeight > 0 ? (
                  <rect
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={barHeight}
                    rx="3"
                    fill={fillColor}
                    opacity={isHovered ? 0.85 : 1}
                  />
                ) : (
                  <line
                    x1={barX}
                    y1={padTop + plotHeight}
                    x2={barX + barWidth}
                    y2={padTop + plotHeight}
                    stroke="#CBD5E1"
                    strokeWidth="2"
                  />
                )}

                <text
                  x={barX + barWidth / 2}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    isSelected
                      ? 'fill-[#0F294A] font-semibold'
                      : 'fill-slate-500 font-normal'
                  }`}
                >
                  {datum.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
