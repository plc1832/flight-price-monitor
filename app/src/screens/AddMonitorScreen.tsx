import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CityPicker } from '../components/CityPicker';
import { createMonitor } from '../services/api';

interface Props {
  navigation: any;
  route: any;
}

export function AddMonitorScreen({ navigation, route }: Props) {
  const { deviceId } = route.params;

  const [origin, setOrigin] = useState({ code: '', name: '' });
  const [dest, setDest] = useState({ code: '', name: '' });
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 86400000));
  const [targetPrice, setTargetPrice] = useState('');
  const [showOrigin, setShowOrigin] = useState(false);
  const [showDest, setShowDest] = useState(false);
  const [showStartDate, setShowStartDate] = useState(false);
  const [showEndDate, setShowEndDate] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!origin.code || !dest.code) {
      Alert.alert('提示', '请选择出发地和目的地');
      return;
    }
    if (origin.code === dest.code) {
      Alert.alert('提示', '出发地和目的地不能相同');
      return;
    }
    if (!targetPrice || parseInt(targetPrice) <= 0) {
      Alert.alert('提示', '请输入有效的目标价格');
      return;
    }
    if (endDate < startDate) {
      Alert.alert('提示', '结束日期不能早于开始日期');
      return;
    }

    setSaving(true);
    try {
      await createMonitor({
        device_id: deviceId,
        origin_code: origin.code,
        origin_name: origin.name,
        dest_code: dest.code,
        dest_name: dest.name,
        depart_date_start: startDate.toISOString().split('T')[0],
        depart_date_end: endDate.toISOString().split('T')[0],
        target_price: parseInt(targetPrice),
      });
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('保存失败', err.message);
    } finally {
      setSaving(false);
    }
  }

  function formatDate(d: Date) { return d.toISOString().split('T')[0]; }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.section}>出发地</Text>
      <TouchableOpacity style={styles.picker} onPress={() => setShowOrigin(true)}>
        <Text style={origin.name ? styles.selected : styles.placeholder}>
          {origin.name || '选择出发城市'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.section}>目的地</Text>
      <TouchableOpacity style={styles.picker} onPress={() => setShowDest(true)}>
        <Text style={dest.name ? styles.selected : styles.placeholder}>
          {dest.name || '选择目的城市'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.section}>出发日期范围</Text>
      <View style={styles.dateRow}>
        <TouchableOpacity
          style={[styles.picker, { flex: 1 }]}
          onPress={() => setShowStartDate(true)}
        >
          <Text style={styles.selected}>{formatDate(startDate)}</Text>
        </TouchableOpacity>
        <Text style={styles.to}>至</Text>
        <TouchableOpacity
          style={[styles.picker, { flex: 1 }]}
          onPress={() => setShowEndDate(true)}
        >
          <Text style={styles.selected}>{formatDate(endDate)}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>目标价格 (¥)</Text>
      <TextInput
        style={styles.input}
        placeholder="例如: 800"
        keyboardType="numeric"
        value={targetPrice}
        onChangeText={setTargetPrice}
      />

      <TouchableOpacity
        style={[styles.button, saving && { opacity: 0.6 }]}
        onPress={handleSave}
        disabled={saving}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>
          {saving ? '保存中...' : '开始监控'}
        </Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />

      <CityPicker visible={showOrigin} onClose={() => setShowOrigin(false)} onSelect={setOrigin} title="选择出发地" />
      <CityPicker visible={showDest} onClose={() => setShowDest(false)} onSelect={setDest} title="选择目的地" />

      {showStartDate && (
        <DateTimePicker
          value={startDate}
          mode="date"
          minimumDate={new Date()}
          onChange={(_, d) => { setShowStartDate(Platform.OS !== 'ios'); if (d) setStartDate(d); }}
        />
      )}
      {showEndDate && (
        <DateTimePicker
          value={endDate}
          mode="date"
          minimumDate={startDate}
          onChange={(_, d) => { setShowEndDate(Platform.OS !== 'ios'); if (d) setEndDate(d); }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa', padding: 16 },
  section: { fontSize: 14, fontWeight: '600', color: '#666', marginTop: 16, marginBottom: 8 },
  picker: {
    backgroundColor: '#fff', borderRadius: 8, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  selected: { fontSize: 16, color: '#333' },
  placeholder: { fontSize: 16, color: '#bbb' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  to: { fontSize: 14, color: '#666' },
  input: {
    backgroundColor: '#fff', borderRadius: 8, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 16,
  },
  button: {
    marginTop: 32, backgroundColor: '#2563EB', borderRadius: 10,
    padding: 16, alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});
