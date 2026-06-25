import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { parseExcelFile, ParsedRow } from '../lib/excelParser';
import { bulkUpsertTransactions } from '../lib/database';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

export default function ImportScreen() {
  const [picking, setPicking] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedRow[]>([]);
  const [stats, setStats] = useState<{ total: number; parsed: number; skipped: number; format: string } | null>(null);

  async function pickFile() {
    try {
      setPicking(true);
      setPreview([]);
      setStats(null);
      setFileName(null);
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'application/octet-stream',
          '*/*',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      setFileName(asset.name);
      setParsing(true);
      const parsed = await parseExcelFile(asset.uri, asset.name);
      setPreview(parsed.rows);
      setStats({
        total: parsed.totalRows,
        parsed: parsed.rows.length,
        skipped: parsed.skipped,
        format: parsed.detectedFormat,
      });
    } catch (e: any) {
      Alert.alert('파일 처리 실패', e?.message ?? '엑셀 파일을 읽을 수 없습니다');
    } finally {
      setPicking(false);
      setParsing(false);
    }
  }

  async function importAll() {
    if (!preview.length) return;
    Alert.alert('업로드', `${preview.length}건을 저장할까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '저장',
        onPress: async () => {
          try {
            setSaving(true);
            const n = await bulkUpsertTransactions(preview);
            Alert.alert('완료', `${n}건 저장됨 (중복 제외)`);
            setPreview([]);
            setStats(null);
            setFileName(null);
          } catch (e: any) {
            Alert.alert('저장 실패', e?.message ?? '');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xxl }}>
        <View style={styles.header}>
          <Text style={styles.title}>엑셀 가져오기</Text>
          <Text style={styles.subtitle}>뱅크샐러드, 카드사 명세서 엑셀 파일을 업로드하세요</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>지원하는 형식</Text>
          <Text style={styles.cardBody}>
            • 뱅크샐러드 거래내역 내보내기 (.xlsx){'\n'}
            • 주요 카드사 이용내역 (신한, KB, 삼성, 현대 등){'\n'}
            • 날짜 + 금액 + 내용 열이 있는 일반 엑셀
          </Text>
          <Text style={styles.cardHint}>
            카테고리는 가맹점명 키워드로 자동 분류되며, 저장 후 수정할 수 있습니다.
          </Text>
        </View>

        <Pressable
          onPress={pickFile}
          disabled={picking || parsing || saving}
          style={({ pressed }) => [styles.pickBtn, pressed && { opacity: 0.8 }]}
        >
          {picking || parsing ? (
            <ActivityIndicator color={COLORS.cream} />
          ) : (
            <>
              <Text style={styles.pickIcon}>📂</Text>
              <Text style={styles.pickText}>엑셀 파일 선택</Text>
            </>
          )}
        </Pressable>

        {fileName && (
          <View style={styles.fileInfo}>
            <Text style={styles.fileName}>📄 {fileName}</Text>
            {stats && (
              <Text style={styles.fileStats}>
                감지된 형식: {stats.format} · 전체 {stats.total}행 · 파싱 {stats.parsed}건 · 제외 {stats.skipped}건
              </Text>
            )}
          </View>
        )}

        {preview.length > 0 && (
          <>
            <View style={styles.previewHeader}>
              <Text style={styles.previewTitle}>미리보기 ({preview.length}건)</Text>
            </View>
            <View style={styles.previewBox}>
              {preview.slice(0, 30).map((r, i) => (
                <View key={i} style={styles.previewRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.previewMemo} numberOfLines={1}>
                      {r.memo || '(메모 없음)'}
                    </Text>
                    <Text style={styles.previewSub}>
                      {r.date} · {r.category}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.previewAmount,
                      { color: r.type === 'expense' ? COLORS.expense : COLORS.income },
                    ]}
                  >
                    {r.type === 'expense' ? '-' : '+'}
                    {r.amount.toLocaleString('ko-KR')}원
                  </Text>
                </View>
              ))}
              {preview.length > 30 && (
                <Text style={styles.previewMore}>외 {preview.length - 30}건...</Text>
              )}
            </View>

            <Pressable
              onPress={importAll}
              disabled={saving}
              style={({ pressed }) => [styles.importBtn, pressed && { opacity: 0.7 }, saving && { opacity: 0.5 }]}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.cream} />
              ) : (
                <Text style={styles.importBtnText}>{preview.length}건 저장하기</Text>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  header: { padding: SPACING.lg },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 24,
    color: COLORS.charcoal,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.charcoalSoft,
    marginTop: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.charcoal,
    marginBottom: SPACING.sm,
  },
  cardBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: COLORS.charcoalSoft,
    lineHeight: 20,
  },
  cardHint: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: SPACING.md,
  },
  pickBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.accent,
    marginHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  pickIcon: { fontSize: 20 },
  pickText: {
    fontFamily: FONTS.semiBold,
    color: COLORS.white,
    fontSize: 16,
  },
  fileInfo: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
  },
  fileName: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.charcoal,
  },
  fileStats: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: SPACING.xs,
  },
  previewHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  previewTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.charcoalSoft,
  },
  previewBox: {
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  previewMemo: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.charcoal,
  },
  previewSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  previewAmount: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    marginLeft: SPACING.sm,
  },
  previewMore: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    padding: SPACING.md,
  },
  importBtn: {
    backgroundColor: COLORS.charcoal,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  importBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.cream,
  },
});
