import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Transaction, Category } from '../types';
import { deleteTransaction, listCategories, listTransactions } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';
import TransactionItem from '../components/TransactionItem';

const PAGE_SIZE = 30;

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function TransactionListScreen() {
  const [month, setMonth] = useState(currentMonth());
  const [items, setItems] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadFirst = useCallback(async (mo: string) => {
    setLoading(true);
    const cats = await listCategories();
    const rows = await listTransactions({ month: mo, limit: PAGE_SIZE, offset: 0 });
    setCategories(cats);
    setItems(rows);
    setHasMore(rows.length === PAGE_SIZE);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadFirst(month);
  }, [month, loadFirst]);

  useFocusEffect(
    useCallback(() => {
      loadFirst(month);
    }, [month, loadFirst])
  );

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const more = await listTransactions({ month, limit: PAGE_SIZE, offset: items.length });
    setItems((prev) => [...prev, ...more]);
    setHasMore(more.length === PAGE_SIZE);
    setLoadingMore(false);
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadFirst(month);
    setRefreshing(false);
  }

  function getCat(t: Transaction): Category | undefined {
    return categories.find((c) => c.id === t.category || c.name === t.category);
  }

  function confirmDelete(t: Transaction) {
    Alert.alert('삭제', '이 거래를 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(t.id);
          setItems((prev) => prev.filter((x) => x.id !== t.id));
        },
      },
    ]);
  }

  const monthTotal = items.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
  const incomeTotal = items.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} style={styles.navBtn}>
          <Text style={styles.navBtnText}>‹</Text>
        </Pressable>
        <View style={styles.monthBox}>
          <Text style={styles.monthText}>{month.replace('-', '. ')}</Text>
          <Text style={styles.monthSub}>
            지출 {monthTotal.toLocaleString('ko-KR')}원 · 수입 {incomeTotal.toLocaleString('ko-KR')}원
          </Text>
        </View>
        <Pressable
          onPress={() => setMonth(shiftMonth(month, 1))}
          style={styles.navBtn}
          disabled={month >= currentMonth()}
        >
          <Text style={[styles.navBtnText, month >= currentMonth() && { color: COLORS.muted }]}>›</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.accent} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TransactionItem
              transaction={item}
              category={getCat(item)}
              onLongPress={() => confirmDelete(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📒</Text>
              <Text style={styles.emptyText}>이번 달 거래가 없습니다</Text>
              <Text style={styles.emptyHint}>홈에서 빠른 입력으로 추가해보세요</Text>
            </View>
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={COLORS.accent} style={{ marginVertical: 16 }} /> : null
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
          }
          contentContainerStyle={items.length === 0 ? { flex: 1 } : undefined}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.cream,
  },
  navBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  navBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    color: COLORS.charcoal,
  },
  monthBox: { flex: 1, alignItems: 'center' },
  monthText: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.charcoal,
  },
  monthSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.charcoalSoft,
    marginTop: 2,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyEmoji: { fontSize: 48, marginBottom: SPACING.md },
  emptyText: {
    fontFamily: FONTS.medium,
    color: COLORS.charcoalSoft,
    fontSize: 15,
  },
  emptyHint: {
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    fontSize: 12,
    marginTop: SPACING.xs,
  },
});
