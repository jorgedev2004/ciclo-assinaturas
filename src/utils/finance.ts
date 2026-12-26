import type {
  BillingCycle,
  Subscription,
  SubscriptionCategory,
} from '../types/subscription';

export const CATEGORY_META: Record<
  SubscriptionCategory,
  { label: string; color: string; bgSoft: string; text: string }
> = {
  entretenimento: {
    label: 'Entretenimento',
    color: '#0f766e',
    bgSoft: 'bg-teal-50 border-teal-200',
    text: 'text-teal-800',
  },
  produtividade: {
    label: 'Produtividade',
    color: '#0284c7',
    bgSoft: 'bg-sky-50 border-sky-200',
    text: 'text-sky-800',
  },
  nuvem_dev: {
    label: 'Nuvem & Dev',
    color: '#4f46e5',
    bgSoft: 'bg-indigo-50 border-indigo-200',
    text: 'text-indigo-800',
  },
  saude: {
    label: 'Saúde & Bem-estar',
    color: '#16a34a',
    bgSoft: 'bg-green-50 border-green-200',
    text: 'text-green-800',
  },
  educacao: {
    label: 'Educação',
    color: '#d97706',
    bgSoft: 'bg-amber-50 border-amber-200',
    text: 'text-amber-800',
  },
  outros: {
    label: 'Outros',
    color: '#64748b',
    bgSoft: 'bg-slate-100 border-slate-200',
    text: 'text-slate-700',
  },
};

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  yearly: 'Anual',
};

export function toMonthly(price: number, cycle: BillingCycle): number {
  if (cycle === 'yearly') return price / 12;
  if (cycle === 'quarterly') return price / 3;
  return price;
}

export function getMonthlyAmount(sub: Subscription): number {
  return toMonthly(sub.price, sub.cycle);
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntil(dateStr: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = parseLocalDate(dateStr);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDateShort(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function getDueBadgeText(days: number): string {
  if (days < 0) return `Venceu há ${Math.abs(days)}d`;
  if (days === 0) return 'Vence hoje';
  if (days === 1) return 'Vence amanhã';
  return `Em ${days} dias`;
}

function escapeCSV(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSubscriptionsCSV(items: Subscription[]): void {
  const header = [
    'Nome',
    'Categoria',
    'Ciclo',
    'Valor Cobrado (R$)',
    'Equivalente Mensal (R$)',
    'Próxima Cobrança',
    'Pagamento',
    'Observações',
  ];

  const rows = items.map((sub) => [
    escapeCSV(sub.name),
    escapeCSV(CATEGORY_META[sub.category].label),
    CYCLE_LABELS[sub.cycle],
    sub.price.toFixed(2).replace('.', ','),
    getMonthlyAmount(sub).toFixed(2).replace('.', ','),
    sub.nextBillingDate,
    escapeCSV(sub.paymentMethod),
    escapeCSV(sub.notes || ''),
  ]);

  const csvContent =
    '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `assinaturas-ciclo-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}