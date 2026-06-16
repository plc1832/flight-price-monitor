import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

export function SettingsScreen() {
  const [testStatus, setTestStatus] = useState('');

  async function testNotification() {
    setTestStatus('发送中...');

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '✅ 测试通知',
          body: '如果你看到这条消息，说明推送功能正常工作！',
        },
        trigger: { seconds: 1 },
      });
      setTestStatus('已发送，请查看通知栏');
    } catch (err: any) {
      setTestStatus('失败: ' + err.message);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.version}>机票比价 v1.0.0</Text>
      <Text style={styles.desc}>
        自动监控全网机票价格，发现降价第一时间通知你。
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>工作原理</Text>
        <Text style={styles.step}>1. 添加出发地和目的地，设定目标价格</Text>
        <Text style={styles.step}>2. 系统每天自动搜索 4 次票价</Text>
        <Text style={styles.step}>3. 价格低于目标价时推送提醒</Text>
        <Text style={styles.step}>4. 查看价格趋势，找到最佳下手时机</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>推送测试</Text>
        <TouchableOpacity style={styles.button} onPress={testNotification} activeOpacity={0.7}>
          <Text style={styles.buttonText}>发送测试通知</Text>
        </TouchableOpacity>
        {testStatus ? <Text style={styles.status}>{testStatus}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>数据来源</Text>
        <Text style={styles.text}>机票价格数据来自公开比价网站（去哪儿等）。价格仅供参考，实际以购买时为准。</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 16 },
  version: { fontSize: 20, fontWeight: '700', color: '#2563EB', textAlign: 'center', marginTop: 20 },
  desc: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 8, marginBottom: 24 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 16, elevation: 1,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 12 },
  step: { fontSize: 14, color: '#666', marginBottom: 8, lineHeight: 20 },
  text: { fontSize: 14, color: '#666', lineHeight: 20 },
  button: {
    backgroundColor: '#2563EB', borderRadius: 8, padding: 12, alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  status: { marginTop: 8, fontSize: 14, color: '#27ae60', textAlign: 'center' },
});
