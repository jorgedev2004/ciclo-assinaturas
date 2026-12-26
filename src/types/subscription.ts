export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';

export type SubscriptionCategory =
  | 'entretenimento'
  | 'produtividade'
  | 'nuvem_dev'
  | 'saude'
  | 'educacao'
  | 'outros';

export interface Subscription {
  id: string;
  name: string;
  price: number;
  cycle: BillingCycle;
  category: SubscriptionCategory;
  nextBillingDate: string; // formato YYYY-MM-DD
  paymentMethod: string;
  notes?: string;
}

export type SortOption = 'monthly_desc' | 'next_billing' | 'name_asc';