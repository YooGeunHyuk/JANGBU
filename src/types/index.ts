export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: string;
  memo: string;
  date: string; // YYYY-MM-DD
  source?: string; // 'manual' | 'excel' | bank name
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string; // emoji
  builtin?: boolean;
}

export interface MonthlySummary {
  totalExpense: number;
  totalIncome: number;
  byCategory: { category: string; amount: number; color: string }[];
  transactionCount: number;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type RootTabParamList = {
  Home: undefined;
  Transactions: undefined;
  Add: undefined;
  Import: undefined;
  Settings: undefined;
};
