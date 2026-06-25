import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native';
import { Category, TransactionType } from '../types';
import { addTransaction } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

interface Props {
  categories: Category[];
  onAdded?: () => void;
}

export default function QuickAdd({ categories, onAdded }: Props) {
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [selectedCat, setSelectedCat] = useState<string>('food');
  const [busy, setBusy] = useState(false);

  const filteredCats = categories.filter((c) => c.type === type);

  async function submit() {
    const n = parseInt(amount.replace(/[^\d]/g, ''), 10);
    if (!n || n <= 0) {
      Alert.alert('금액을 입력하세요');
      return;
    }
    try {
      setBusy(true);
      const today = new Date().toISOString().slice(0, 10);
      await addTransaction({
        amount: n,
        type,
        category: selectedCat,
        memo: '',
        date: today,
        source: 'manual',
      });
      setAmount('');
      onAdded?.();
    } catch (e: any) {
      Alert.alert('저장 실패', e?.message ?? '');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.typeRow}>
        <Pressable
          onPress={() => setType('expense')}
          style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
        >
          <Text style={[styles.typeText, type === 'expense' && styles.typeTextActive]}>지출</Text>
        </Pressable>
        <Pressable
          onPress={() => setType('income')}
          style={[styles.typeBtn, type === 'income' && styles.typeBtnActive]}
        >
          <Text style={[styles.typeText, type === 'income' && styles.typeTextActive]}>수입</Text>
        </Pressable>
      </View>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="금액"
          placeholderTextColor={COLORS.muted}
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <Text style={styles.unit}>원</Text>
        <Pressable
          onPress={submit}
          disabled={busy}
          style={({ pressed }) => [styles.submit, pressed && { opacity: 0.7 }, busy && { opacity: 0.5 }]}
        >
          <Text style={styles.submitText}>저장</Text>
        </Pressable>
      </View>
      <View style={styles.chips}>
        {filteredCats.slice(0, 6).map((c) => (
          <Pressable
            key={c.id}
            onPress={() => setSelectedCat(c.id)}
            style={[styles.chip, selectedCat === c.id && styles.chipActive]}
          >
            <Text style={styles.chipIcon}>{c.icon}</Text>
            <Text style={[styles.chipText, selectedCat === c.id && styles.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.creamDark,
    borderRadius: RADIUS.md,
    padding: 3,
    marginBottom: SPACING.md,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
  },
  typeBtnActive: { backgroundColor: COLORS.white },
  typeText: { fontFamily: FONTS.medium, color: COLORS.muted, fontSize: 14 },
  typeTextActive: { color: COLORS.charcoal },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 22,
    color: COLORS.charcoal,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  unit: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    color: COLORS.charcoalSoft,
    marginHorizontal: SPACING.sm,
  },
  submit: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
  },
  submitText: {
    fontFamily: FONTS.semiBold,
    color: COLORS.white,
    fontSize: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.cream,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.accent + '33',
    borderColor: COLORS.accent,
  },
  chipIcon: { fontSize: 14, marginRight: 4 },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.charcoalSoft,
  },
  chipTextActive: { color: COLORS.charcoal },
});
