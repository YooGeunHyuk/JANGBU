import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Category, TransactionType } from '../types';
import {
  clearSupabaseConfig,
  loadSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
} from '../lib/supabase';
import { addCategory, deleteCategory, listCategories } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

const PALETTE = ['#E07856', '#C99063', '#7C9EB2', '#B5719A', '#8FA876', '#9B7BB8', '#D4A574', '#5B8AAE'];

export default function SettingsScreen() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [connected, setConnected] = useState<'unknown' | 'ok' | 'fail' | 'none'>('unknown');
  const [testing, setTesting] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<TransactionType>('expense');
  const [newCatIcon, setNewCatIcon] = useState('📌');
  const [newCatColor, setNewCatColor] = useState(PALETTE[0]);

  const load = useCallback(async () => {
    const cfg = await loadSupabaseConfig();
    if (cfg) {
      setUrl(cfg.url);
      setKey(cfg.anonKey);
      const t = await testSupabaseConnection();
      setConnected(t.ok ? 'ok' : 'fail');
    } else {
      setConnected('none');
    }
    const cats = await listCategories();
    setCategories(cats);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function saveCfg() {
    if (!url.trim() || !key.trim()) {
      Alert.alert('URL과 KEY를 모두 입력하세요');
      return;
    }
    try {
      setSavingCfg(true);
      await saveSupabaseConfig({ url: url.trim(), anonKey: key.trim() });
      const t = await testSupabaseConnection();
      setConnected(t.ok ? 'ok' : 'fail');
      if (t.ok) {
        Alert.alert('연결 성공', '클라우드 모드로 전환되었습니다');
      } else {
        Alert.alert('연결 실패', t.error ?? '');
      }
    } finally {
      setSavingCfg(false);
    }
  }

  async function testNow() {
    setTesting(true);
    const t = await testSupabaseConnection();
    setConnected(t.ok ? 'ok' : 'fail');
    setTesting(false);
    Alert.alert(t.ok ? '연결 성공' : '연결 실패', t.error ?? 'transactions 테이블에 접근할 수 있습니다');
  }

  async function disconnect() {
    Alert.alert('연결 해제', '로컬 모드로 전환합니다. (로컬 데이터는 유지됩니다)', [
      { text: '취소', style: 'cancel' },
      {
        text: '해제',
        style: 'destructive',
        onPress: async () => {
          await clearSupabaseConfig();
          setUrl('');
          setKey('');
          setConnected('none');
        },
      },
    ]);
  }

  async function addNewCategory() {
    if (!newCatName.trim()) {
      Alert.alert('카테고리 이름을 입력하세요');
      return;
    }
    await addCategory({
      name: newCatName.trim(),
      type: newCatType,
      icon: newCatIcon || '📌',
      color: newCatColor,
    });
    setNewCatName('');
    setNewCatIcon('📌');
    const cats = await listCategories();
    setCategories(cats);
  }

  async function removeCategory(c: Category) {
    if (c.builtin) {
      Alert.alert('기본 카테고리는 삭제할 수 없습니다');
      return;
    }
    Alert.alert('삭제', `"${c.name}" 카테고리를 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(c.id);
          const cats = await listCategories();
          setCategories(cats);
        },
      },
    ]);
  }

  const connectionLabel = {
    unknown: '확인 중…',
    ok: '✅ 연결됨',
    fail: '❌ 연결 실패',
    none: '⚪ 로컬 모드',
  }[connected];

  const customCats = categories.filter((c) => !c.builtin);
  const builtinCats = categories.filter((c) => c.builtin);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xxl }}>
        <View style={styles.header}>
          <Text style={styles.title}>설정</Text>
        </View>

        <Text style={styles.sectionTitle}>Supabase 연결</Text>
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <Text style={styles.status}>{connectionLabel}</Text>
          </View>
          <Text style={styles.label}>URL</Text>
          <TextInput
            style={styles.input}
            placeholder="https://xxxx.supabase.co"
            placeholderTextColor={COLORS.muted}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.label}>ANON KEY</Text>
          <TextInput
            style={styles.input}
            placeholder="eyJ..."
            placeholderTextColor={COLORS.muted}
            value={key}
            onChangeText={setKey}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <View style={styles.btnRow}>
            <Pressable
              onPress={saveCfg}
              disabled={savingCfg}
              style={({ pressed }) => [styles.btnPrimary, pressed && { opacity: 0.7 }]}
            >
              {savingCfg ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnPrimaryText}>저장</Text>}
            </Pressable>
            <Pressable
              onPress={testNow}
              disabled={testing || !url || !key}
              style={({ pressed }) => [styles.btnSecondary, pressed && { opacity: 0.7 }, (!url || !key) && { opacity: 0.5 }]}
            >
              {testing ? (
                <ActivityIndicator color={COLORS.charcoal} />
              ) : (
                <Text style={styles.btnSecondaryText}>연결 테스트</Text>
              )}
            </Pressable>
          </View>
          {connected === 'ok' && (
            <Pressable onPress={disconnect} style={styles.linkBtn}>
              <Text style={styles.linkText}>연결 해제</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.schemaCard}>
          <Text style={styles.schemaTitle}>📋 Supabase 테이블 스키마</Text>
          <Text style={styles.schemaCode}>
            {`create table transactions (
  id uuid primary key,
  amount numeric not null,
  type text not null,
  category text not null,
  memo text default '',
  date date not null,
  source text default 'manual',
  created_at timestamptz default now()
);`}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>카테고리 관리</Text>
        <View style={styles.card}>
          <Text style={styles.label}>새 카테고리</Text>
          <View style={styles.typeRow}>
            <Pressable
              onPress={() => setNewCatType('expense')}
              style={[styles.typeMini, newCatType === 'expense' && styles.typeMiniActive]}
            >
              <Text style={[styles.typeMiniText, newCatType === 'expense' && styles.typeMiniTextActive]}>지출</Text>
            </Pressable>
            <Pressable
              onPress={() => setNewCatType('income')}
              style={[styles.typeMini, newCatType === 'income' && styles.typeMiniActive]}
            >
              <Text style={[styles.typeMiniText, newCatType === 'income' && styles.typeMiniTextActive]}>수입</Text>
            </Pressable>
          </View>
          <View style={styles.newCatRow}>
            <TextInput
              style={styles.iconInput}
              value={newCatIcon}
              onChangeText={setNewCatIcon}
              maxLength={2}
            />
            <TextInput
              style={styles.nameInput}
              placeholder="카테고리 이름"
              placeholderTextColor={COLORS.muted}
              value={newCatName}
              onChangeText={setNewCatName}
            />
          </View>
          <View style={styles.paletteRow}>
            {PALETTE.map((p) => (
              <Pressable
                key={p}
                onPress={() => setNewCatColor(p)}
                style={[
                  styles.paletteDot,
                  { backgroundColor: p },
                  newCatColor === p && styles.paletteDotActive,
                ]}
              />
            ))}
          </View>
          <Pressable onPress={addNewCategory} style={({ pressed }) => [styles.btnPrimary, pressed && { opacity: 0.7 }]}>
            <Text style={styles.btnPrimaryText}>추가</Text>
          </Pressable>
        </View>

        {customCats.length > 0 && (
          <>
            <Text style={styles.sectionSub}>내 카테고리</Text>
            <View style={styles.catList}>
              {customCats.map((c) => (
                <View key={c.id} style={styles.catRow}>
                  <View style={[styles.catDot, { backgroundColor: c.color }]} />
                  <Text style={styles.catIcon}>{c.icon}</Text>
                  <Text style={styles.catName}>{c.name}</Text>
                  <Text style={styles.catType}>{c.type === 'expense' ? '지출' : '수입'}</Text>
                  <Pressable onPress={() => removeCategory(c)} style={styles.delBtn}>
                    <Text style={styles.delBtnText}>삭제</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={styles.sectionSub}>기본 카테고리</Text>
        <View style={styles.catList}>
          {builtinCats.map((c) => (
            <View key={c.id} style={styles.catRow}>
              <View style={[styles.catDot, { backgroundColor: c.color }]} />
              <Text style={styles.catIcon}>{c.icon}</Text>
              <Text style={styles.catName}>{c.name}</Text>
              <Text style={styles.catType}>{c.type === 'expense' ? '지출' : '수입'}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  header: { padding: SPACING.lg },
  title: { fontFamily: FONTS.bold, fontSize: 24, color: COLORS.charcoal },
  sectionTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.charcoalSoft,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  sectionSub: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.muted,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
  },
  statusRow: { marginBottom: SPACING.md },
  status: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.charcoalSoft },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.charcoalSoft,
    marginBottom: SPACING.xs,
    marginTop: SPACING.sm,
  },
  input: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.charcoal,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SPACING.sm,
  },
  btnRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: COLORS.charcoal,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  btnPrimaryText: { fontFamily: FONTS.semiBold, color: COLORS.cream, fontSize: 14 },
  btnSecondary: {
    flex: 1,
    backgroundColor: COLORS.cream,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnSecondaryText: { fontFamily: FONTS.semiBold, color: COLORS.charcoal, fontSize: 14 },
  linkBtn: { marginTop: SPACING.md, alignItems: 'center' },
  linkText: { fontFamily: FONTS.medium, color: COLORS.expense, fontSize: 13 },
  schemaCard: {
    backgroundColor: COLORS.charcoal,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  schemaTitle: {
    fontFamily: FONTS.semiBold,
    color: COLORS.cream,
    fontSize: 13,
    marginBottom: SPACING.sm,
  },
  schemaCode: {
    fontFamily: 'Courier',
    color: COLORS.cream,
    fontSize: 11,
    lineHeight: 16,
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.creamDark,
    borderRadius: RADIUS.sm,
    padding: 2,
    marginBottom: SPACING.sm,
  },
  typeMini: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
  },
  typeMiniActive: { backgroundColor: COLORS.white },
  typeMiniText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.muted },
  typeMiniTextActive: { color: COLORS.charcoal },
  newCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginVertical: SPACING.sm,
  },
  iconInput: {
    width: 50,
    height: 44,
    backgroundColor: COLORS.cream,
    borderRadius: RADIUS.md,
    textAlign: 'center',
    fontSize: 20,
  },
  nameInput: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.charcoal,
    paddingHorizontal: SPACING.md,
    height: 44,
    backgroundColor: COLORS.cream,
    borderRadius: RADIUS.md,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginVertical: SPACING.sm,
  },
  paletteDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  paletteDotActive: {
    borderWidth: 3,
    borderColor: COLORS.charcoal,
  },
  catList: {
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: SPACING.sm },
  catIcon: { fontSize: 18, marginRight: SPACING.sm },
  catName: { flex: 1, fontFamily: FONTS.medium, fontSize: 14, color: COLORS.charcoal },
  catType: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.muted,
    marginRight: SPACING.sm,
  },
  delBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  delBtnText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.expense },
});
