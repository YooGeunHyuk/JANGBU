import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Transaction, Category, MonthlySummary } from '../types';
import { getMonthlySummary, listCategories, listTransactions, getMode } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';
import CategoryChart from '../components/CategoryChart';
import QuickAdd from '../components/QuickAdd';
import TransactionItem from '../components/TransactionItem';

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [mode, setMode] = useState<'supabase' | 'local'>('local');

  const load = useCallback(async () => {
    const cats = await listCategories();
    const m = await getMode();
    const s = await getMonthlySummary(currentMonth(), cats);
    const r = await listTransactions({ limit: 5 });
    setCategories(cats);
    setSummary(s);
    setRecent(r);
    setMode(m);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function getCat(t: Transaction): Category | undefined {
    return categories.find((c) => c.id === t.category || c.name === t.category);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  const month = currentMonth();
  const [y, m] = month.split('-');
  const monthLabel = `${y}년 ${parseInt(m, 10)}월`;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}
        contentContainerStyle={{ paddingBottom: SPACING.xxl }}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>장부</Text>
            <Text style={styles.headerSub}>{monthLabel}</Text>
          </View>
          <View style={[styles.modeChip, mode === 'supabase' ? styles.modeOn : styles.modeOff]}>
            <Text style={styles.modeText}>{mode === 'supabase' ? '☁️ 클라우드' : '📱 로컬'}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>이번 달 지출</Text>
          <Text style={styles.summaryExpense}>{summary?.totalExpense.toLocaleString('ko-KR') ?? 0}원</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>수입</Text>
              <Text style={[styles.summaryItemValue, { color: COLORS.income }]}>
                +{summary?.totalIncome.toLocaleString('ko-KR') ?? 0}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>거래</Text>
              <Text style={styles.summaryItemValue}>{summary?.transactionCount ?? 0}건</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemLabel}>잔액</Text>
              <Text style={styles.summaryItemValue}>
                {((summary?.totalIncome ?? 0) - (summary?.totalExpense ?? 0)).toLocaleString('ko-KR')}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>빠른 입력</Text>
        <QuickAdd categories={categories} onAdded={load} />

        <Text style={styles.sectionTitle}>카테고리별 지출</Text>
        <CategoryChart data={summary?.byCategory ?? []} total={summary?.totalExpense ?? 0} />

        <Text style={styles.sectionTitle}>최근 거래</Text>
        <View style={styles.recentBox}>
          {recent.length === 0 ? (
            <Text style={styles.emptyText}>거래 내역이 없습니다</Text>
          ) : (
            recent.map((t) => <TransactionItem key={t.id} transaction={t} category={getCat(t)} />)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  headerTitle: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    color: COLORS.charcoal,
  },
  headerSub: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.charcoalSoft,
    marginTop: 2,
  },
  modeChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 999,
  },
  modeOn: { backgroundColor: COLORS.income + '22' },
  modeOff: { backgroundColor: COLORS.creamDark },
  modeText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.charcoalSoft,
  },
  summaryCard: {
    backgroundColor: COLORS.charcoal,
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  summaryLabel: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.cream + 'BB',
  },
  summaryExpense: {
    fontFamily: FONTS.bold,
    fontSize: 32,
    color: COLORS.cream,
    marginTop: SPACING.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.cream + '33',
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryItemLabel: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.cream + '99',
  },
  summaryItemValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.cream,
    marginTop: 2,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.cream + '33',
  },
  sectionTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.charcoalSoft,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.lg,
  },
  recentBox: {
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  emptyText: {
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    padding: SPACING.lg,
    textAlign: 'center',
  },
});
