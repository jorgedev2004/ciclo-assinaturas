import type { Subscription } from '../types/subscription';

function offsetDaysISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeedSubscriptions(): Subscription[] {
  return [
    {
      id: 'sub-1',
      name: 'Streaming de Música',
      price: 27.9,
      cycle: 'monthly',
      category: 'entretenimento',
      nextBillingDate: offsetDaysISO(2),
      paymentMethod: 'Cartão de crédito',
      notes: 'Plano compartilhado',
    },
    {
      id: 'sub-2',
      name: 'Armazenamento em Nuvem',
      price: 14.9,
      cycle: 'monthly',
      category: 'nuvem_dev',
      nextBillingDate: offsetDaysISO(5),
      paymentMethod: 'Cartão de crédito',
      notes: 'Backup automático de fotos e arquivos',
    },
    {
      id: 'sub-3',
      name: 'Streaming de Vídeo',
      price: 44.9,
      cycle: 'monthly',
      category: 'entretenimento',
      nextBillingDate: offsetDaysISO(6),
      paymentMethod: 'PIX recorrente',
    },
    {
      id: 'sub-4',
      name: 'Assistente de IA',
      price: 99.9,
      cycle: 'monthly',
      category: 'produtividade',
      nextBillingDate: offsetDaysISO(12),
      paymentMethod: 'Cartão de crédito',
      notes: 'Uso para estudos e projetos',
    },
    {
      id: 'sub-5',
      name: 'Academia',
      price: 119.9,
      cycle: 'monthly',
      category: 'saude',
      nextBillingDate: offsetDaysISO(18),
      paymentMethod: 'Débito automático',
    },
    {
      id: 'sub-6',
      name: 'Plataforma de Cursos Tech',
      price: 960.0,
      cycle: 'yearly',
      category: 'educacao',
      nextBillingDate: offsetDaysISO(45),
      paymentMethod: 'Cartão de crédito',
      notes: 'Renovação anual (equivale a R$ 80/mês)',
    },
    {
      id: 'sub-7',
      name: 'Domínio & Hospedagem Web',
      price: 180.0,
      cycle: 'yearly',
      category: 'nuvem_dev',
      nextBillingDate: offsetDaysISO(110),
      paymentMethod: 'PIX recorrente',
    },
  ];
}