import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CreditCard,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import type {
  SortOption,
  Subscription,
  SubscriptionCategory,
} from './types/subscription';
import { createSeedSubscriptions } from './data/seed';
import {
  CATEGORY_META,
  CYCLE_LABELS,
  exportSubscriptionsCSV,
  formatBRL,
  formatDateShort,
  getDaysUntil,
  getDueBadgeText,
  getMonthlyAmount,
} from './utils/finance';
import { CategoryChart, type CategorySlice } from './components/CategoryChart';
import { SubscriptionModal } from './components/SubscriptionModal';

const STORAGE_KEY = 'ciclo_assinaturas_v1';

function loadInitialSubscriptions(): Subscription[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Subscription[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // usa os dados de exemplo caso localStorage esteja indisponível
  }
  return createSeedSubscriptions();
}

export function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    loadInitialSubscriptions
  );
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | SubscriptionCategory
  >('all');
  const [sortBy, setSortBy] = useState<SortOption>('next_billing');

  // Modo simulação ("E se eu cancelar?")
  const [simulationMode, setSimulationMode] = useState(false);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);

  // Modal de cadastro / edição
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
    } catch {
      // ignora se o navegador bloquear escrita
    }
  }, [subscriptions]);

  const activeForMetrics = useMemo(() => {
    if (!simulationMode) return subscriptions;
    return subscriptions.filter((sub) => !excludedIds.includes(sub.id));
  }, [subscriptions, simulationMode, excludedIds]);

  const totalMonthlyBase = useMemo(
    () => subscriptions.reduce((sum, s) => sum + getMonthlyAmount(s), 0),
    [subscriptions]
  );

  const totalMonthlyActive = useMemo(
    () => activeForMetrics.reduce((sum, s) => sum + getMonthlyAmount(s), 0),
    [activeForMetrics]
  );

  const monthlySavings = Math.max(0, totalMonthlyBase - totalMonthlyActive);

  const upcomingCount = useMemo(
    () =>
      activeForMetrics.filter((sub) => {
        const d = getDaysUntil(sub.nextBillingDate);
        return d >= 0 && d <= 7;
      }).length,
    [activeForMetrics]
  );

  const categorySlices = useMemo<CategorySlice[]>(() => {
    const map = new Map<SubscriptionCategory, CategorySlice>();
    for (const sub of activeForMetrics) {
      const current = map.get(sub.category);
      const monthly = getMonthlyAmount(sub);
      if (current) {
        current.monthlyTotal += monthly;
        current.count += 1;
      } else {
        map.set(sub.category, {
          category: sub.category,
          monthlyTotal: monthly,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.monthlyTotal - a.monthlyTotal
    );
  }, [activeForMetrics]);

  const visibleSubscriptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions
      .filter((sub) => {
        const matchCat =
          selectedCategory === 'all' || sub.category === selectedCategory;
        const matchSearch =
          !q ||
          sub.name.toLowerCase().includes(q) ||
          (sub.notes || '').toLowerCase().includes(q) ||
          CATEGORY_META[sub.category].label.toLowerCase().includes(q);
        return matchCat && matchSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'monthly_desc') {
          return getMonthlyAmount(b) - getMonthlyAmount(a);
        }
        if (sortBy === 'name_asc') {
          return a.name.localeCompare(b.name, 'pt-BR');
        }
        return a.nextBillingDate.localeCompare(b.nextBillingDate);
      });
  }, [subscriptions, search, selectedCategory, sortBy]);

  const handleSaveSubscription = (
    data: Omit<Subscription, 'id'>,
    existingId?: string
  ) => {
    if (existingId) {
      setSubscriptions((prev) =>
        prev.map((item) =>
          item.id === existingId ? { ...data, id: existingId } : item
        )
      );
    } else {
      const id = `sub-${Date.now()}`;
      setSubscriptions((prev) => [{ ...data, id }, ...prev]);
    }
  };

  const handleDelete = (id: string) => {
    setSubscriptions((prev) => prev.filter((item) => item.id !== id));
    setExcludedIds((prev) => prev.filter((item) => item !== id));
  };

  const toggleExcluded = (id: string) => {
    setExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSimulation = () => {
    setSimulationMode((prev) => {
      if (prev) setExcludedIds([]);
      return !prev;
    });
  };

  const handleResetDemo = () => {
    setSubscriptions(createSeedSubscriptions());
    setExcludedIds([]);
    setSelectedCategory('all');
    setSearch('');
  };

  return (
    <div className="min-h-screen bg-[#f4f6f5] text-slate-900">
      {/* HEADER */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold text-white">
              C
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">
                Ciclo
              </h1>
              <p className="text-xs text-slate-500">
                Assinaturas & gastos recorrentes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleSimulation}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                simulationMode
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {simulationMode ? 'Simulação ativa' : 'Simular cortes'}
            </button>

            <button
              type="button"
              onClick={() => exportSubscriptionsCSV(activeForMetrics)}
              disabled={activeForMetrics.length === 0}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSub(null);
                setModalOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Nova assinatura
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-7">
        {/* BANNER DO MODO SIMULAÇÃO */}
        {simulationMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <p>
              <strong>Modo simulação:</strong> clique nas caixas à esquerda de
              cada serviço para ver quanto você economizaria em 12 meses sem
              apagar nada.
            </p>
            {excludedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setExcludedIds([])}
                className="cursor-pointer text-xs font-semibold underline hover:text-emerald-700"
              >
                Remarcar todas ({excludedIds.length})
              </button>
            )}
          </div>
        )}

        {/* CARDS DE MÉTRICAS */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Gasto mensal</span>
              <Wallet className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="tabular mt-2 text-2xl font-bold text-slate-900">
              {formatBRL(totalMonthlyActive)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Anuais e trimestrais divididos por mês
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Projeção em 12 meses</span>
              <Calendar className="h-4 w-4 text-sky-700" />
            </div>
            <p className="tabular mt-2 text-2xl font-bold text-slate-900">
              {formatBRL(totalMonthlyActive * 12)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeForMetrics.length} assinatura(s) considerada(s)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Próximos 7 dias</span>
              <AlertCircle
                className={`h-4 w-4 ${upcomingCount > 0 ? 'text-amber-600' : 'text-slate-400'}`}
              />
            </div>
            <p className="tabular mt-2 text-2xl font-bold text-slate-900">
              {upcomingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {upcomingCount === 0
                ? 'Nenhuma cobrança próxima'
                : 'Cobrança(s) chegando'}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-5 transition ${
              monthlySavings > 0
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-slate-500">
              <span
                className={`text-xs font-medium ${monthlySavings > 0 ? 'text-emerald-800' : ''}`}
              >
                Economia simulada / ano
              </span>
              <TrendingDown
                className={`h-4 w-4 ${monthlySavings > 0 ? 'text-emerald-700' : 'text-slate-400'}`}
              />
            </div>
            <p
              className={`tabular mt-2 text-2xl font-bold ${
                monthlySavings > 0 ? 'text-emerald-800' : 'text-slate-900'
              }`}
            >
              {formatBRL(monthlySavings * 12)}
            </p>
            <p
              className={`mt-1 text-xs ${monthlySavings > 0 ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              {monthlySavings > 0
                ? `${formatBRL(monthlySavings)}/mês a menos`
                : 'Ative "Simular cortes" para testar'}
            </p>
          </div>
        </section>

        {/* LAYOUT PRINCIPAL: LISTA + GRÁFICO */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* LISTA E FILTROS */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar assinatura, categoria ou nota..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Limpar busca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Ordenar assinaturas"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-600"
                >
                  <option value="next_billing">Próxima cobrança</option>
                  <option value="monthly_desc">Maior valor mensal</option>
                  <option value="name_asc">Nome (A–Z)</option>
                </select>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedCategory === 'all'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  Todas
                </button>
                {(Object.keys(CATEGORY_META) as SubscriptionCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(
                          selectedCategory === cat ? 'all' : cat
                        )
                      }
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                        selectedCategory === cat
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {CATEGORY_META[cat].label}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* CARDS DAS ASSINATURAS */}
            <div className="space-y-3">
              {visibleSubscriptions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Nenhuma assinatura encontrada com os filtros atuais.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restaurar exemplos
                  </button>
                </div>
              ) : (
                visibleSubscriptions.map((sub) => {
                  const meta = CATEGORY_META[sub.category];
                  const days = getDaysUntil(sub.nextBillingDate);
                  const isUpcoming = days >= 0 && days <= 7;
                  const isOverdue = days < 0;
                  const isExcluded =
                    simulationMode && excludedIds.includes(sub.id);
                  const monthlyEq = getMonthlyAmount(sub);

                  return (
                    <article
                      key={sub.id}
                      className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                        isExcluded
                          ? 'border-slate-200 opacity-55'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        {simulationMode && (
                          <button
                            type="button"
                            onClick={() => toggleExcluded(sub.id)}
                            aria-label={
                              isExcluded
                                ? `Incluir ${sub.name} na simulação`
                                : `Simular corte de ${sub.name}`
                            }
                            className={`mt-1 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border transition ${
                              isExcluded
                                ? 'border-slate-300 bg-white'
                                : 'border-emerald-700 bg-emerald-700 text-white'
                            }`}
                          >
                            {!isExcluded && <Check className="h-3.5 w-3.5" />}
                          </button>
                        )}

                        <span
                          className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className={`text-sm font-semibold text-slate-900 ${
                                isExcluded ? 'line-through' : ''
                              }`}
                            >
                              {sub.name}
                            </h3>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.bgSoft} ${meta.text}`}
                            >
                              {meta.label}
                            </span>
                            {(isUpcoming || isOverdue) && !isExcluded && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  isOverdue
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {getDueBadgeText(days)}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span>
                              Cobrança: {formatDateShort(sub.nextBillingDate)} (
                              {CYCLE_LABELS[sub.cycle]})
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <CreditCard className="h-3 w-3" />
                              {sub.paymentMethod}
                            </span>
                          </div>

                          {sub.notes && (
                            <p className="text-xs text-slate-500">
                              {sub.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p
                            className={`tabular text-base font-bold text-slate-900 ${
                              isExcluded ? 'line-through' : ''
                            }`}
                          >
                            {formatBRL(sub.price)}
                            <span className="text-xs font-normal text-slate-500">
                              /
                              {sub.cycle === 'monthly'
                                ? 'mês'
                                : sub.cycle === 'quarterly'
                                  ? 'tri'
                                  : 'ano'}
                            </span>
                          </p>
                          {sub.cycle !== 'monthly' && (
                            <p className="tabular text-[11px] font-medium text-emerald-700">
                              ≈ {formatBRL(monthlyEq)}/mês
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSub(sub);
                              setModalOpen(true);
                            }}
                            aria-label={`Editar ${sub.name}`}
                            className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sub.id)}
                            aria-label={`Excluir ${sub.name}`}
                            className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* PAINEL LATERAL COM GRÁFICO */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Gastos por categoria
                </h2>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="cursor-pointer text-xs font-medium text-emerald-700 hover:underline"
                  >
                    Limpar filtro
                  </button>
                )}
              </div>

              <CategoryChart
                slices={categorySlices}
                totalMonthly={totalMonthlyActive}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-500">
              <span>Dados salvos no navegador</span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-slate-700 hover:text-emerald-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Resetar exemplos
              </button>
            </div>
          </aside>
        </section>
      </main>

      <SubscriptionModal
        open={modalOpen}
        editing={editingSub}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveSubscription}
      />
    </div>
  );
}

export default App;