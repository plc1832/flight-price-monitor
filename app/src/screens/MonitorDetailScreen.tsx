import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, Switch,
} from 'react-native';
import { PriceChart } from '../components/PriceChart';
import { getPriceHistory, updateMonitor, deleteMonitor, PriceRecord } from '../services/api';
import type { Monitor } from '../services/api';

interface Props {
  navigation: any;
  route: any;
  onMonitorDeleted: () => void;
}

export function MonitorDetailScreen({ navigation, route, onMonitorDeleted }: Props) {
  const { monitor: initialMonitor } = route.params;
  const [monitor, setMonitor] = useState<Monitor>(initialMonitor);
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<Array<{ flight_date: string; price: number }>>([]);

  useEffect(() => {
    loadData();
  }, [monitor.id]);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getPriceHistory(monitor.id);

      // 按日期分组取最低价
      const dateMap = new Map<string, number>();
      data.forEach((r) => {
        const existing = dateMap.get(r.flight_date);
        if (existing == null || r.price < existing) {
          dateMap.set(r.flight_date, r.price);
        }
      });

      const chart = Array.from(dateMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, price]) => ({ flight_date: date, price }));

      setPrices(data);
      setChartData(chart);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function toggleNotify(value: boolean) {
    await updateMonitor(monitor.id, { notify_enabled: value } as any);
    setMonitor({ ...monitor, notify_enabled: value });
  }

  async function handleDelete() {
    Alert.alert('删除监控', '删除后将无法恢复', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除', style: 'destructive', onPress: async () => {
          await deleteMonitor(monitor.id);
          onMonitorDeleted();
          navigation.goBack();
        }
      },
    ]);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const isBelow = monitor.lowest_seen_price != null && monitor.lowest_seen_price <= monitor.target_price;

  return (
    <ScrollView style={styles.container}>
      {/* 概览卡片 */}
      <View style={styles.card}>
        <Text style={styles.route}>{monitor.origin_name} → {monitor.dest_name}</Text>
        <Text style={styles.dates}>
          {monitor.depart_date_start} ~ {monitor.depart_date_end}
        </Text>

        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>目标价</Text>
            <Text style={styles.statValue}>¥{monitor.target_price}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>历史最低</Text>
            <Text style={[styles.statValue, isBelow && { color: '#27ae60' }]}>
              {monitor.lowest_seen_price != null ? `¥${monitor.lowest_seen_price}` : '—'}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>数据点</Text>
            <Text style={styles.statValue}>{prices.length}</Text>
          </View>
        </View>
      </View>

      {/* 价格趋势图 */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>价格趋势</Text>
        {chartData.length >= 2 ? (
          <PriceChart data={chartData} targetPrice={monitor.target_price} />
        ) : (
          <Text style={styles.emptyText}>数据不足，至少需要 2 个数据点才能显示图表</Text>
        )}
      </View>

      {/* 通知开关 */}
      <View style={styles.card}>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>降价通知</Text>
          <Switch
            value={monitor.notify_enabled}
            onValueChange={toggleNotify}
            trackColor={{ false: '#ddd', true: '#2563EB' }}
          />
        </View>
      </View>

      {/* 最近价格 */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>最近价格记录</Text>
        {prices.slice(0, 20).map((p, i) => (
          <View key={i} style={styles.priceRow}>
            <Text style={styles.priceDate}>{p.flight_date}</Text>
            <Text style={styles.priceAirline}>{p.airline || '未知航司'}</Text>
            <Text style={[styles.priceValue, p.price <= monitor.target_price && { color: '#27ae60' }]}>
              ¥{p.price}
            </Text>
          </View>
        ))}
        {prices.length === 0 && (
          <Text style={styles.emptyText}>暂无价格数据，等待爬虫执行中...</Text>
        )}
      </View>

      {/* 删除按钮 */}
      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.7}>
        <Text style={styles.deleteText}>删除此监控</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, margin: 16, marginBottom: 0, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4 },
  route: { fontSize: 24, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  dates: { fontSize: 14, color: '#999', marginBottom: 16 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 16 },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  statValue: { fontSize: 20, fontWeight: '600', color: '#333' },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 12 },
  emptyText: { color: '#999', fontSize: 14, textAlign: 'center', paddingVertical: 20 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 16, color: '#333' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f8f8f8' },
  priceDate: { fontSize: 14, color: '#666', width: 90 },
  priceAirline: { fontSize: 14, color: '#999', flex: 1 },
  priceValue: { fontSize: 14, fontWeight: '600', color: '#333' },
  deleteBtn: { margin: 16, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#e74c3c', alignItems: 'center' },
  deleteText: { color: '#e74c3c', fontSize: 16, fontWeight: '500' },
});
