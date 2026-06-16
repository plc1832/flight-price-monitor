import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface Monitor {
  id: string;
  origin_name: string;
  dest_name: string;
  target_price: number;
  lowest_seen_price: number | null;
  lowest_seen_date: string | null;
  depart_date_start: string;
  depart_date_end: string;
  notify_enabled: boolean;
}

interface Props {
  monitor: Monitor;
  onPress: () => void;
}

export function MonitorCard({ monitor, onPress }: Props) {
  const { origin_name, dest_name, target_price, lowest_seen_price } = monitor;

  const isBelow = lowest_seen_price != null && lowest_seen_price <= target_price;
  const dropPercent = lowest_seen_price != null
    ? Math.round(((target_price - lowest_seen_price) / target_price) * 100)
    : 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <Text style={styles.route}>
          {origin_name} → {dest_name}
        </Text>
        {!monitor.notify_enabled && (
          <Text style={styles.muted}>通知已关</Text>
        )}
      </View>

      <View style={styles.body}>
        <View>
          <Text style={styles.label}>目标价</Text>
          <Text style={styles.value}>¥{target_price}</Text>
        </View>

        <View style={styles.center}>
          <Text style={styles.label}>当前最低</Text>
          <Text style={[styles.value, isBelow && styles.alert]}>
            {lowest_seen_price != null ? `¥${lowest_seen_price}` : '—'}
          </Text>
        </View>

        <View>
          <Text style={styles.label}>状态</Text>
          <Text style={[styles.status, isBelow ? styles.below : styles.above]}>
            {lowest_seen_price == null ? '暂无数据'
              : isBelow ? `↓${dropPercent}%` : `超目标 →${-dropPercent}%`}
          </Text>
        </View>
      </View>

      <Text style={styles.date}>
        {monitor.depart_date_start} ~ {monitor.depart_date_end}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  route: { fontSize: 20, fontWeight: '700', color: '#1a1a2e' },
  muted: { fontSize: 12, color: '#999' },
  body: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  center: { alignItems: 'center' },
  label: { fontSize: 12, color: '#999', marginBottom: 4 },
  value: { fontSize: 18, fontWeight: '600', color: '#333' },
  alert: { color: '#e74c3c' },
  status: { fontSize: 16, fontWeight: '600' },
  below: { color: '#27ae60' },
  above: { color: '#e74c3c' },
  date: { fontSize: 12, color: '#aaa', marginTop: 4 },
});
