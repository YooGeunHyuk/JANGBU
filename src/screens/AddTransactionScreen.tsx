import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Category, TransactionType } from '../types';
import { addTransaction, listCategories } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatNumberInput(s: string): string {
  const digits = s.replace(/[^\d]/g, '');
  if (!digits) return '';
  return parseInt(digits, 10).toLocaleString('ko-KR');
}

function parseAmount(s: string): number {
  return parseInt(s.replace(/[^\d]/g, ''), 10) || 0;
}

function shiftDate(date: string, delta: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

export default function AddTransactionScreen() {
  const navigation = useNavigation();
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [date, setDate] = useState(todayStr());
  const [selectedCat, setSelectedCat] = useState<string>('food');
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listCategories().then(setCategories);
  }, []);

  useEffect(() => {
    const filtered = categories.filter((c) => c.type === type);
    if (filtered.length && !filtered.find((c) => c.id === selectedCat)) {
      setSelectedCat(filtered[0].id);
    }
  }, [type, categories]);

  async function save() {
    const n = parseAmount(amount);
    if (n <= 0) {
      Alert.alert('금액을 입력하세요');
      return;
    }
    try {
      setBusy(true);
      await addTransaction({
        amount: n,
        type,
        category: selectedCat,
        memo: memo.trim(),
        date,
        source: 'manual',
      });
      Alert.alert('저장됨', `${n.toLocaleString('ko-KR')}원 (${type === 'expense' ? '지출' : '수입'})`, [
        { text: '계속 입력', onPress: () => { setAmount(''); setMemo(''); } },
        { text: '완료', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('저장 실패', e?.message ?? '');
    } finally {
      setBusy(false);
    }
  }

  const filteredCats = categories.filter((c) => c.type === type);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xxl }}>
          <View style={styles.header}>
            <Text style={styles.title}>거래 추가</Text>
          </View>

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

          <View style={styles.card}>
            <Text style={styles.label}>금액</Text>
            <View style={styles.amountRow}>
              <TextInput
                style={styles.amountInput}
                placeholder="0"
                placeholderTextColor={COLORS.muted}
                keyboardType="numeric"
                value={amount}
                onChangeText={(t) => setAmount(formatNumberInput(t))}
                autoFocus
              />
              <Text style={styles.amountUnit}>원</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>카테고리</Text>
            <View style={styles.catGrid}>
              {filteredCats.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setSelectedCat(c.id)}
                  style={[styles.catBtn, selectedCat === c.id && { backgroundColor: c.color + '33', borderColor: c.color }]}
                >
                  <Text style={styles.catIcon}>{c.icon}</Text>
                  <Text style={styles.catName}>{c.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>메모</Text>
            <TextInput
              style={styles.memoInput}
              placeholder="예) 점심, 카페, 마트"
              placeholderTextColor={COLORS.muted}
              value={memo}
              onChangeText={setMemo}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>날짜</Text>
            <View style={styles.dateRow}>
              <Pressable onPress={() => setDate(shiftDate(date, -1))} style={styles.dateNav}>
                <Text style={styles.dateNavText}>‹</Text>
              </Pressable>
              <View style={styles.dateBox}>
                <Text style={styles.dateText}>{date}</Text>
                {date === todayStr() && <Text style={styles.dateBadge}>오늘</Text>}
              </View>
              <Pressable
                onPress={() => setDate(shiftDate(date, 1))}
                style={styles.dateNav}
                disabled={date >= todayStr()}
              >
                <Text style={[styles.dateNavText, date >= todayStr() && { color: COLORS.muted }]}>›</Text>
              </Pressable>
            </View>
            <View style={styles.quickDateRow}>
              {[
                { label: '오늘', d: todayStr() },
                { label: '어제', d: shiftDate(todayStr(), -1) },
                { label: '2일 전', d: shiftDate(todayStr(), -2) },
                { label: '3일 전', d: shiftDate(todayStr(), -3) },
              ].map((q) => (
                <Pressable
                  key={q.label}
                  onPress={() => setDate(q.d)}
                  style={[styles.quickDate, date === q.d && styles.quickDateActive]}
                >
                  <Text style={[styles.quickDateText, date === q.d && styles.quickDateTextActive]}>
                    {q.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            onPress={save}
            disabled={busy}
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.7 }, busy && { opacity: 0.5 }]}
          >
            <Text style={styles.saveBtnText}>저장</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  header: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 24,
    color: COLORS.charcoal,
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.creamDark,
    borderRadius: RADIUS.md,
    padding: 3,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
  },
  typeBtnActive: { backgroundColor: COLORS.white },
  typeText: { fontFamily: FONTS.medium, color: COLORS.muted, fontSize: 15 },
  typeTextActive: { color: COLORS.charcoal },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.charcoalSoft,
    marginBottom: SPACING.sm,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  amountInput: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 32,
    color: COLORS.charcoal,
    padding: 0,
  },
  amountUnit: {
    fontFamily: FONTS.semiBold,
    fontSize: 18,
    color: COLORS.charcoalSoft,
    marginLeft: SPACING.sm,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  catBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 999,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catIcon: { fontSize: 16, marginRight: 4 },
  catName: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.charcoal,
  },
  memoInput: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    color: COLORS.charcoal,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  dateNav: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.cream,
  },
  dateNavText: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    color: COLORS.charcoal,
  },
  dateBox: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dateText: {
    fontFamily: FONTS.semiBold,
    fontSize: 18,
    color: COLORS.charcoal,
  },
  dateBadge: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.accent,
    marginLeft: SPACING.sm,
    backgroundColor: COLORS.accent + '22',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: 999,
  },
  quickDateRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  quickDate: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 999,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickDateActive: {
    backgroundColor: COLORS.accent + '22',
    borderColor: COLORS.accent,
  },
  quickDateText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.charcoalSoft,
  },
  quickDateTextActive: { color: COLORS.charcoal },
  saveBtn: {
    backgroundColor: COLORS.charcoal,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.cream,
  },
});
