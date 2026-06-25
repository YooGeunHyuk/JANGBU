import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfig } from '../types';

// ============================================
// 여기에 Supabase URL/KEY를 직접 넣을 수도 있습니다.
// 비워두면 설정 화면(SettingsScreen)에서 입력한 값을 사용하고,
// 그것도 없으면 AsyncStorage 로컬 모드로 동작합니다.
// ============================================
const HARDCODED_URL = 'https://wnjpnblfynvbsfmehpzo.supabase.co';
const HARDCODED_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduanBuYmxmeW52YnNmbWVocHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4NjM2MjQsImV4cCI6MjA5MzQzOTYyNH0.k_DpC4t972eVMN5VNTc6j0m3DRrxUzODAKDrQSWJRA4';

const STORAGE_KEY = '@jangbu/supabase_config';

let client: SupabaseClient | null = null;
let currentConfig: SupabaseConfig | null = null;

export async function loadSupabaseConfig(): Promise<SupabaseConfig | null> {
  if (HARDCODED_URL && HARDCODED_KEY) {
    return { url: HARDCODED_URL, anonKey: HARDCODED_KEY };
  }
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (!parsed.url || !parsed.anonKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveSupabaseConfig(config: SupabaseConfig): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  currentConfig = config;
  client = null; // 강제로 재생성
}

export async function clearSupabaseConfig(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
  currentConfig = null;
  client = null;
}

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (client) return client;
  const config = currentConfig ?? (await loadSupabaseConfig());
  if (!config) return null;
  currentConfig = config;
  client = createClient(config.url, config.anonKey, {
    auth: {
      storage: AsyncStorage as any,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

export async function isSupabaseConfigured(): Promise<boolean> {
  return (await loadSupabaseConfig()) !== null;
}

export async function testSupabaseConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    const c = await getSupabaseClient();
    if (!c) return { ok: false, error: '설정이 없습니다' };
    const { error } = await c.from('transactions').select('id').limit(1);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? '알 수 없는 오류' };
  }
}
