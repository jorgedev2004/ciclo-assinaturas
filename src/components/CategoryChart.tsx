import { useState } from 'react';
import type { SubscriptionCategory } from '../types/subscription';
import { CATEGORY_META, formatBRL } from '../utils/finance';

export interface CategorySlice {
  category: SubscriptionCategory;
  monthlyTotal: number;
  count: number;
}

interface CategoryChartProps {
  slices: CategorySlice[];
  totalMonthly: number;
  selectedCategory: 'all' | SubscriptionCategory;
  onSelectCategory: (cat: 'all' | SubscriptionCategory) => void;
}

export function CategoryChart({
  slices,
  totalMonthly,
  selectedCategory,
  onSelectCategory,
}: CategoryChartProps) {
  const [hovered, setHovered] = useState<SubscriptionCategory | null>(null);

  const size = 188;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const focusedCategory =
    hovered ?? (selectedCategory !== 'all' ? selectedCategory : null);
  const focusedSlice = slices.find((s) => s.category === focusedCategory);

  let accumulatedOffset = 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="Distribuição mensal por categoria"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />

          {totalMonthly > 0 &&
            slices.map((slice) => {
              const fraction = slice.monthlyTotal / totalMonthly;
              const dashLength = fraction * circumference;
              const dashOffset = -accumulatedOffset;
              accumulatedOffset += dashLength;

              const isDimmed =
                focusedCategory !== null && focusedCategory !== slice.category;

              return (
                <circle
                  key={slice.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={CATEGORY_META[slice.category].color}
                  strokeWidth={
                    focusedCategory === slice.category
                      ? strokeWidth + 3
                      : strokeWidth
                  }
                  strokeDasharray={`${Math.max(dashLength - 2, 0)} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="cursor-pointer transition-all duration-300"
                  style={{ opacity: isDimmed ? 0.3 : 1 }}
                  onMouseEnter={() => setHovered(slice.category)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() =>
                    onSelectCategory(
                      selectedCategory === slice.category
                        ? 'all'
                        : slice.category
                    )
                  }
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {focusedSlice
              ? CATEGORY_META[focusedSlice.category].label
              : 'Total / mês'}
          </span>
          <span className="tabular mt-0.5 text-xl font-bold text-slate-900">
            {formatBRL(focusedSlice ? focusedSlice.monthlyTotal : totalMonthly)}
          </span>
          <span className="tabular text-xs font-medium text-slate-500">
            {focusedSlice && totalMonthly > 0
              ? `${Math.round((focusedSlice.monthlyTotal / totalMonthly) * 100)}% do total`
              : `${slices.reduce((a, b) => a + b.count, 0)} ativa(s)`}
          </span>
        </div>
      </div>

      {/* Legenda clicável com barras de proporção */}
      {slices.length === 0 ? (
        <p className="text-center text-sm text-slate-500">
          Nenhuma assinatura ativa para exibir.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {slices.map((slice) => {
            const meta = CATEGORY_META[slice.category];
            const pct =
              totalMonthly > 0
                ? Math.round((slice.monthlyTotal / totalMonthly) * 100)
                : 0;
            const isSelected = selectedCategory === slice.category;

            return (
              <li key={slice.category}>
                <button
                  type="button"
                  onMouseEnter={() => setHovered(slice.category)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() =>
                    onSelectCategory(isSelected ? 'all' : slice.category)
                  }
                  className={`w-full cursor-pointer rounded-lg border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </span>
                    <span className="tabular font-semibold text-slate-900">
                      {formatBRL(slice.monthlyTotal)}{' '}
                      <span className="font-normal text-slate-500">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}