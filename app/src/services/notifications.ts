import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    console.log('Push needs physical device');
    return null;
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let final = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    final = status;
  }
  if (final !== 'granted') return null;

  const token = (await Notifications.getExpoPushTokenAsync()).data;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: '机票降价提醒',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  // 注册到 Supabase
  await supabase.from('devices').upsert({
    push_token: token,
    device_name: Device.deviceName || 'unknown',
    platform: Platform.OS,
    is_active: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'push_token' });

  return token;
}

export function listenForNotifications(navigation: any) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (data?.monitorId) {
      navigation.navigate('MonitorDetail', { monitorId: data.monitorId });
    }
  });
}
