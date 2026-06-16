import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';

interface Props {
  data: Array<{ flight_date: string; price: number }>;
  targetPrice: number;
}

export function PriceChart({ data, targetPrice }: Props) {
  if (data.length < 2) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>数据不足，至少需要2个数据点</Text>
      </View>
    );
  }

  // 取最近30天，按日期分组取最低价
  const recent = data.slice(0, 30).reverse();

  const labels = recent
    .filter((_, i) => i % Math.max(1, Math.floor(recent.length / 5)) === 0)
    .map(d => d.flight_date.slice(5)); // MM-DD

  const prices = recent.map(d => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices, targetPrice);

  return (
    <View style={styles.container}>
      <LineChart
        data={{
          labels,
          datasets: [
            { data: prices, color: () => '#2563EB', strokeWidth: 2 },
            { data: Array(recent.length).fill(targetPrice), color: () => '#e74c3c', strokeWidth: 1, withDots: false },
          ],
        }}
        width={Dimensions.get('window').width - 48}
        height={200}
        yAxisSuffix="¥"
        yAxisInterval={1}
        fromZero={false}
        chartConfig={{
          backgroundColor: '#fff',
          backgroundGradientFrom: '#fff',
          backgroundGradientTo: '#fff',
          decimalCount: 0,
          color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
          labelColor: () => '#999',
          propsForDots: { r: '3', strokeWidth: '1' },
          propsForBackgroundLines: { stroke: '#f0f0f0' },
        }}
        bezier
        style={styles.chart}
      />
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#2563EB' }]} />
          <Text style={styles.legendText}>实际价格</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#e74c3c' }]} />
          <Text style={styles.legendText}>目标价 ¥{targetPrice}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 8 },
  chart: { borderRadius: 8, marginLeft: -8 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#999', fontSize: 14 },
  legend: { flexDirection: 'row', gap: 20, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: '#666' },
});
