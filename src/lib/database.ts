import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, Category, MonthlySummary } from '../types';
import { getSupabaseClient } from './supabase';
import { DEFAULT_CATEGORIES } from './categories';

const LOCAL_TX_KEY = '@jangbu/local_transactions';
const LOCAL_CAT_KEY = '@jangbu/local_categories';

function uuid(): string {
  // 간단한 RFC4122 v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function readLocalTransactions(): Promise<Transaction[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_TX_KEY);
    return raw ? (JSON.parse(raw) as Transaction[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalTransactions(txs: Transaction[]): Promise<void> {
  await AsyncStorage.setItem(LOCAL_TX_KEY, JSON.stringify(txs));
}

export async function getMode(): Promise<'supabase' | 'local'> {
  const c = await getSupabaseClient();
  return c ? 'supabase' : 'local';
}

// ---------- Transactions ----------

export async function listTransactions(opts?: {
  month?: string; // YYYY-MM
  limit?: number;
  offset?: number;
}): Promise<Transaction[]> {
  const c = await getSupabaseClient();
  if (c) {
    let q = c.from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false });
    if (opts?.month) {
      const start = `${opts.month}-01`;
      const [y, m] = opts.month.split('-').map(Number);
      const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      q = q.gte('date', start).lt('date', next);
    }
    if (opts?.limit !== undefined) {
      const from = opts.offset ?? 0;
      q = q.range(from, from + opts.limit - 1);
    }
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Transaction[];
  }

  let txs = await readLocalTransactions();
  if (opts?.month) {
    txs = txs.filter((t) => t.date.startsWith(opts.month!));
  }
  txs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created_at ?? '').localeCompare(a.created_at ?? '')));
  if (opts?.limit !== undefined) {
    const from = opts.offset ?? 0;
    txs = txs.slice(from, from + opts.limit);
  }
  return txs;
}

export async function addTransaction(input: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> {
  const tx: Transaction = {
    ...input,
    id: uuid(),
    created_at: new Date().toISOString(),
  };
  const c = await getSupabaseClient();
  if (c) {
    const { data, error } = await c.from('transactions').insert(tx).select().single();
    if (error) throw error;
    return data as Transaction;
  }
  const txs = await readLocalTransactions();
  txs.push(tx);
  await writeLocalTransactions(txs);
  return tx;
}

export async function updateTransaction(id: string, patch: Partial<Transaction>): Promise<void> {
  const c = await getSupabaseClient();
  if (c) {
    const { error } = await c.from('transactions').update(patch).eq('id', id);
    if (error) throw error;
    return;
  }
  const txs = await readLocalTransactions();
  const idx = txs.findIndex((t) => t.id === id);
  if (idx >= 0) {
    txs[idx] = { ...txs[idx], ...patch };
    await writeLocalTransactions(txs);
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const c = await getSupabaseClient();
  if (c) {
    const { error } = await c.from('transactions').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const txs = await readLocalTransactions();
  await writeLocalTransactions(txs.filter((t) => t.id !== id));
}

export async function bulkUpsertTransactions(rows: Omit<Transaction, 'id' | 'created_at'>[]): Promise<number> {
  const now = new Date().toISOString();
  const withIds: Transaction[] = rows.map((r) => ({
    ...r,
    id: uuid(),
    created_at: now,
  }));
  const c = await getSupabaseClient();
  if (c) {
    // 중복 방지를 위해 (date, amount, memo) 기준 외부키 처리는 서버 스키마에 따라 다름.
    // 여기서는 단순 insert.
    const { error } = await c.from('transactions').insert(withIds);
    if (error) throw error;
    return withIds.length;
  }
  const existing = await readLocalTransactions();
  // 중복 제거: 같은 날짜+금액+메모 조합은 건너뜀
  const key = (t: Pick<Transaction, 'date' | 'amount' | 'memo'>) => `${t.date}|${t.amount}|${t.memo}`;
  const seen = new Set(existing.map(key));
  const fresh = withIds.filter((t) => !seen.has(key(t)));
  await writeLocalTransactions([...existing, ...fresh]);
  return fresh.length;
}

// ---------- Summary ----------

export async function getMonthlySummary(month: string, categories: Category[]): Promise<MonthlySummary> {
  const txs = await listTransactions({ month });
  let totalExpense = 0;
  let totalIncome = 0;
  const catMap = new Map<string, number>();
  for (const t of txs) {
    if (t.type === 'expense') {
      totalExpense += t.amount;
      catMap.set(t.category, (catMap.get(t.category) ?? 0) + t.amount);
    } else {
      totalIncome += t.amount;
    }
  }
  const byCategory = Array.from(catMap.entries())
    .map(([catId, amount]) => {
      const cat = categories.find((c) => c.id === catId || c.name === catId);
      return {
        category: cat?.name ?? catId,
        amount,
        color: cat?.color ?? '#9B8B7A',
      };
    })
    .sort((a, b) => b.amount - a.amount);
  return { totalExpense, totalIncome, byCategory, transactionCount: txs.length };
}

// ---------- Categories ----------

export async function listCategories(): Promise<Category[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_CAT_KEY);
    const custom = raw ? (JSON.parse(raw) as Category[]) : [];
    return [...DEFAULT_CATEGORIES, ...custom];
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function addCategory(cat: Omit<Category, 'id' | 'builtin'>): Promise<Category> {
  const raw = await AsyncStorage.getItem(LOCAL_CAT_KEY);
  const custom: Category[] = raw ? JSON.parse(raw) : [];
  const newCat: Category = { ...cat, id: uuid(), builtin: false };
  custom.push(newCat);
  await AsyncStorage.setItem(LOCAL_CAT_KEY, JSON.stringify(custom));
  return newCat;
}

export async function deleteCategory(id: string): Promise<void> {
  const raw = await AsyncStorage.getItem(LOCAL_CAT_KEY);
  const custom: Category[] = raw ? JSON.parse(raw) : [];
  await AsyncStorage.setItem(LOCAL_CAT_KEY, JSON.stringify(custom.filter((c) => c.id !== id)));
}
