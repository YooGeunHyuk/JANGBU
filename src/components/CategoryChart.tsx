import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { COLORS, FONTS, RADIUS, SPACING } from '../lib/theme';

interface CategorySlice {
  category: string;
  amount: number;
  color: string;
}

interface Props {
  data: CategorySlice[];
  total: number;
}

const screenWidth = Dimensions.get('window').width;

export default function CategoryChart({ data, total }: Props) {
  if (!data.length || total === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>아직 지출 내역이 없습니다</Text>
      </View>
    );
  }

  const chartData = data.slice(0, 8).map((d) => ({
    name: d.category,
    amount: d.amount,
    color: d.color,
    legendFontColor: COLORS.charcoal,
    legendFontSize: 12,
  }));

  return (
    <View style={styles.container}>
      <PieChart
        data={chartData}
        width={screenWidth - SPACING.lg * 2}
        height={200}
        chartConfig={{
          backgroundColor: COLORS.cream,
          backgroundGradientFrom: COLORS.cream,
          backgroundGradientTo: COLORS.cream,
          color: () => COLORS.charcoal,
          labelColor: () => COLORS.charcoal,
        }}
        accessor="amount"
        backgroundColor="transparent"
        paddingLeft="0"
        absolute={false}
        hasLegend={false}
        center={[screenWidth / 4 - SPACING.lg, 0]}
      />
      <View style={styles.legend}>
        {data.slice(0, 8).map((d) => {
          const pct = ((d.amount / total) * 100).toFixed(0);
          return (
            <View key={d.category} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: d.color }]} />
              <Text style={styles.legendName} numberOfLines={1}>
                {d.category}
              </Text>
              <Text style={styles.legendPct}>{pct}%</Text>
              <Text style={styles.legendAmount}>{d.amount.toLocaleString('ko-KR')}원</Text>
            </View>
          );
        })}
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
  empty: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    marginHorizontal: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    fontSize: 14,
  },
  legend: {
    marginTop: SPACING.md,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: SPACING.sm,
  },
  legendName: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.charcoal,
  },
  legendPct: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.muted,
    width: 40,
    textAlign: 'right',
  },
  legendAmount: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.charcoal,
    marginLeft: SPACING.md,
    width: 90,
    textAlign: 'right',
  },
});
