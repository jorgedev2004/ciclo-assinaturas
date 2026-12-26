import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  BillingCycle,
  Subscription,
  SubscriptionCategory,
} from '../types/subscription';
import {
  CATEGORY_META,
  CYCLE_LABELS,
  formatBRL,
  getTodayISO,
  toMonthly,
} from '../utils/finance';

interface SubscriptionModalProps {
  open: boolean;
  editing: Subscription | null;
  onClose: () => void;
  onSave: (data: Omit<Subscription, 'id'>, existingId?: string) => void;
}

const PAYMENT_OPTIONS = [
  'Cartão de crédito',
  'PIX recorrente',
  'Débito automático',
  'Boleto',
];

export function SubscriptionModal({
  open,
  editing,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const [name, setName] = useState('');
  const [priceText, setPriceText] = useState('');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [category, setCategory] =
    useState<SubscriptionCategory>('entretenimento');
  const [nextBillingDate, setNextBillingDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_OPTIONS[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setPriceText(editing.price.toFixed(2).replace('.', ','));
      setCycle(editing.cycle);
      setCategory(editing.category);
      setNextBillingDate(editing.nextBillingDate);
      setPaymentMethod(editing.paymentMethod);
      setNotes(editing.notes || '');
    } else {
      setName('');
      setPriceText('');
      setCycle('monthly');
      setCategory('entretenimento');
      setNextBillingDate(getTodayISO());
      setPaymentMethod(PAYMENT_OPTIONS[0]);
      setNotes('');
    }
    setError('');
  }, [open, editing]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const parsedPrice = Number(priceText.replace(',', '.'));
  const hasValidPreview = Number.isFinite(parsedPrice) && parsedPrice > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Informe o nome do serviço ou assinatura.');
      return;
    }
    if (!hasValidPreview) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!nextBillingDate) {
      setError('Selecione a data da próxima cobrança.');
      return;
    }

    onSave(
      {
        name: name.trim(),
        price: parsedPrice,
        cycle,
        category,
        nextBillingDate,
        paymentMethod,
        notes: notes.trim() || undefined,
      },
      editing?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 id="modal-title" className="text-lg font-semibold text-slate-900">
            {editing ? 'Editar assinatura' : 'Nova assinatura'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="sub-name"
              className="block text-xs font-medium text-slate-700"
            >
              Nome do serviço
            </label>
            <input
              id="sub-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Spotify, Academia, Hospedagem..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sub-price"
                className="block text-xs font-medium text-slate-700"
              >
                Valor cobrado (R$)
              </label>
              <input
                id="sub-price"
                type="text"
                inputMode="decimal"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="49,90"
                className="tabular mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="sub-cycle"
                className="block text-xs font-medium text-slate-700"
              >
                Ciclo de cobrança
              </label>
              <select
                id="sub-cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value as BillingCycle)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              >
                {(Object.keys(CYCLE_LABELS) as BillingCycle[]).map((c) => (
                  <option key={c} value={c}>
                    {CYCLE_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasValidPreview && cycle !== 'monthly' && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              Equivalente mensal:{' '}
              <strong className="tabular">
                {formatBRL(toMonthly(parsedPrice, cycle))}/mês
              </strong>
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sub-category"
                className="block text-xs font-medium text-slate-700"
              >
                Categoria
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as SubscriptionCategory)
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              >
                {(Object.keys(CATEGORY_META) as SubscriptionCategory[]).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_META[cat].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="sub-date"
                className="block text-xs font-medium text-slate-700"
              >
                Próxima cobrança
              </label>
              <input
                id="sub-date"
                type="date"
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-payment"
              className="block text-xs font-medium text-slate-700"
            >
              Forma de pagamento
            </label>
            <select
              id="sub-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            >
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sub-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Observações (opcional)
            </label>
            <input
              id="sub-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Divide com mais 1 pessoa, cancelar após projeto..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
            >
              {editing ? 'Salvar alterações' : 'Adicionar assinatura'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}