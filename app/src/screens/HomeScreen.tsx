import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MonitorCard } from '../components/MonitorCard';
import { getMonitors, deleteMonitor, Monitor } from '../services/api';

interface Props {
  navigation: any;
  deviceId: number;
  onMonitorDeleted: () => void;
}

export function HomeScreen({ navigation, deviceId, onMonitorDeleted }: Props) {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadMonitors();
    }, [])
  );

  async function loadMonitors() {
    setLoading(true);
    try {
      const data = await getMonitors(deviceId);
      setMonitors(data);
    } catch (err) {
      Alert.alert('错误', '加载监控列表失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    Alert.alert('确认删除', '删除后将无法恢复', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除', style: 'destructive', onPress: async () => {
          await deleteMonitor(id);
          onMonitorDeleted();
          loadMonitors();
        }
      },
    ]);
  }

  function renderItem({ item }: { item: Monitor }) {
    return (
      <TouchableOpacity
        onLongPress={() => handleDelete(item.id)}
        activeOpacity={0.7}
      >
        <MonitorCard
          monitor={item}
          onPress={() => navigation.navigate('MonitorDetail', { monitor: item })}
        />
      </TouchableOpacity>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {monitors.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>还没有监控任务</Text>
          <Text style={styles.emptySubtitle}>点击下方按钮添加你的第一条机票监控</Text>
        </View>
      ) : (
        <FlatList
          data={monitors}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onRefresh={loadMonitors}
          refreshing={loading}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddMonitor', { deviceId })}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#999', textAlign: 'center' },
  list: { paddingVertical: 8 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#2563EB',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { fontSize: 28, color: '#fff', marginTop: -2 },
});
