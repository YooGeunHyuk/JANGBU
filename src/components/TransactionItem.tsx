import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Transaction, Category } from '../types';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

interface Props {
  transaction: Transaction;
  category?: Category;
  onPress?: () => void;
  onLongPress?: () => void;
}

function formatAmount(n: number): string {
  return n.toLocaleString('ko-KR');
}

export default function TransactionItem({ transaction, category, onPress, onLongPress }: Props) {
  const isExpense = transaction.type === 'expense';
  const sign = isExpense ? '-' : '+';
  const color = isExpense ? COLORS.expense : COLORS.income;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.iconWrap, { backgroundColor: (category?.color ?? COLORS.muted) + '22' }]}>
        <Text style={styles.icon}>{category?.icon ?? '📌'}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={styles.memo} numberOfLines={1}>
          {transaction.memo || category?.name || '거래'}
        </Text>
        <Text style={styles.sub}>
          {category?.name ?? transaction.category}
          {transaction.source && transaction.source !== 'manual' ? ` · ${transaction.source}` : ''}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color }]}>
          {sign}
          {formatAmount(transaction.amount)}원
        </Text>
        <Text style={styles.date}>{transaction.date.slice(5).replace('-', '.')}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  pressed: { backgroundColor: COLORS.creamDark },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  icon: { fontSize: 20 },
  middle: { flex: 1 },
  memo: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.charcoal,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  right: { alignItems: 'flex-end' },
  amount: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  date: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
});
