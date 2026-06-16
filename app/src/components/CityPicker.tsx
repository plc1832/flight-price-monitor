import React, { useState } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  Modal, StyleSheet,
} from 'react-native';

// 国内主要城市 IATA 代码
const CITIES = [
  { code: 'BJS', name: '北京' }, { code: 'SHA', name: '上海' },
  { code: 'CAN', name: '广州' }, { code: 'SZX', name: '深圳' },
  { code: 'CTU', name: '成都' }, { code: 'CKG', name: '重庆' },
  { code: 'HGH', name: '杭州' }, { code: 'NKG', name: '南京' },
  { code: 'WUH', name: '武汉' }, { code: 'XIY', name: '西安' },
  { code: 'CGO', name: '郑州' }, { code: 'TNA', name: '济南' },
  { code: 'TAO', name: '青岛' }, { code: 'DLC', name: '大连' },
  { code: 'SHE', name: '沈阳' }, { code: 'HRB', name: '哈尔滨' },
  { code: 'CSX', name: '长沙' }, { code: 'FOC', name: '福州' },
  { code: 'XMN', name: '厦门' }, { code: 'KMG', name: '昆明' },
  { code: 'KWE', name: '贵阳' }, { code: 'NNG', name: '南宁' },
  { code: 'HAK', name: '海口' }, { code: 'SYX', name: '三亚' },
  { code: 'URC', name: '乌鲁木齐' }, { code: 'LHW', name: '兰州' },
  { code: 'INC', name: '银川' }, { code: 'XNN', name: '西宁' },
  { code: 'TXN', name: '黄山' }, { code: 'LJG', name: '丽江' },
  { code: 'HET', name: '呼和浩特' }, { code: 'TYN', name: '太原' },
  { code: 'SJW', name: '石家庄' }, { code: 'NGB', name: '宁波' },
  { code: 'WNZ', name: '温州' }, { code: 'CZX', name: '常州' },
  { code: 'WUX', name: '无锡' }, { code: 'NTG', name: '南通' },
  { code: 'HFE', name: '合肥' }, { code: 'KHN', name: '南昌' },
  { code: 'YNT', name: '烟台' }, { code: 'WEH', name: '威海' },
  { code: 'LYI', name: '临沂' }, { code: 'JNZ', name: '锦州' },
  { code: 'CGQ', name: '长春' }, { code: 'LXA', name: '拉萨' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (city: { code: string; name: string }) => void;
  title: string;
}

export function CityPicker({ visible, onClose, onSelect, title }: Props) {
  const [search, setSearch] = useState('');

  const filtered = CITIES.filter(c =>
    c.name.includes(search) || c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.cancel}>取消</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder="搜索城市..."
            value={search}
            onChangeText={setSearch}
            autoFocus
          />

          <FlatList
            data={filtered}
            keyExtractor={item => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.item}
                onPress={() => { onSelect(item); onClose(); }}
              >
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemCode}>{item.code}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  container: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, height: '70%', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700' },
  cancel: { fontSize: 16, color: '#2563EB' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, fontSize: 16, marginBottom: 12 },
  item: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemName: { fontSize: 16 },
  itemCode: { fontSize: 14, color: '#999' },
});
