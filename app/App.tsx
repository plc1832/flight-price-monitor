import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, Text, TouchableOpacity } from 'react-native';

import { HomeScreen } from './src/screens/HomeScreen';
import { AddMonitorScreen } from './src/screens/AddMonitorScreen';
import { MonitorDetailScreen } from './src/screens/MonitorDetailScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { registerForPushNotifications, listenForNotifications } from './src/services/notifications';
import { getDeviceId } from './src/services/api';

const Stack = createNativeStackNavigator();

export default function App() {
  const [deviceId, setDeviceId] = useState<number>(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      const token = await registerForPushNotifications();
      if (token) {
        const id = await getDeviceId(token);
        if (id) setDeviceId(id);
      } else {
        // 开发模式或模拟器没 token 也能用
        setDeviceId(1);
      }
      setReady(true);
    }
    init();
  }, []);

  // 监听计数器，用于触发刷新
  const [deleteCount, setDeleteCount] = useState(0);

  if (!ready) return null;

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#2563EB' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        <Stack.Screen
          name="Home"
          options={({ navigation }) => ({
            title: '机票比价',
            headerRight: () => (
              <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
                <Text style={{ color: '#fff', fontSize: 14 }}>设置</Text>
              </TouchableOpacity>
            ),
          })}
        >
          {(props) => (
            <HomeScreen
              {...props}
              deviceId={deviceId}
              onMonitorDeleted={() => setDeleteCount(c => c + 1)}
            />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="AddMonitor"
          component={AddMonitorScreen}
          options={{ title: '添加监控' }}
        />

        <Stack.Screen name="MonitorDetail" options={{ title: '价格详情' }}>
          {(props) => (
            <MonitorDetailScreen
              {...props}
              onMonitorDeleted={() => setDeleteCount(c => c + 1)}
            />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: '设置' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
