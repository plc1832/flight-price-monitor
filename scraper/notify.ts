/**
 * 推送通知服务
 * 检测降价后通过 Expo Push 发通知到用户手机
 */

import { createClient } from '@supabase/supabase-js';
import { Expo } from 'expo-server-sdk';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

const expo = new Expo();

interface Monitor {
  id: string;
  device_id: number;
  origin_name: string;
  dest_name: string;
  target_price: number;
  lowest_seen_price: number | null;
  notify_enabled: boolean;
}

export async function checkAndNotify(
  monitor: Monitor,
  newPrice: number,
  flightDate: string
): Promise<void> {
  // 1. 价格低于目标价？
  if (newPrice >= monitor.target_price) return;

  // 2. 通知已开启？
  if (!monitor.notify_enabled) return;

  // 3. 24h 内是否已通知过？
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: recent } = await supabase
    .from('notification_log')
    .select('id')
    .eq('monitor_id', monitor.id)
    .eq('status', 'sent')
    .gte('sent_at', dayAgo)
    .limit(1);

  if (recent && recent.length > 0) {
    console.log(`  [Notify] Skipped: already notified within 24h`);
    return;
  }

  // 4. 降价幅度 ≥ 5%？
  if (monitor.lowest_seen_price != null) {
    const drop = ((monitor.lowest_seen_price - newPrice) / monitor.lowest_seen_price) * 100;
    if (drop < 5) {
      console.log(`  [Notify] Skipped: drop ${drop.toFixed(1)}% < 5%`);
      return;
    }
  }

  // 5. 更新最低价
  await supabase
    .from('monitors')
    .update({
      lowest_seen_price: newPrice,
      lowest_seen_date: flightDate,
      updated_at: new Date().toISOString(),
    })
    .eq('id', monitor.id);

  // 6. 获取设备推送 token
  const { data: device } = await supabase
    .from('devices')
    .select('push_token')
    .eq('id', monitor.device_id)
    .eq('is_active', true)
    .single();

  if (!device?.push_token) {
    await supabase.from('notification_log').insert({
      monitor_id: monitor.id,
      price: newPrice,
      target_price: monitor.target_price,
      flight_date: flightDate,
      status: 'failed',
      error_msg: 'No device token',
    });
    return;
  }

  if (!Expo.isExpoPushToken(device.push_token)) {
    console.log(`  [Notify] Invalid push token`);
    return;
  }

  // 7. 发送推送
  try {
    const tickets = await expo.sendPushNotificationsAsync([{
      to: device.push_token,
      sound: 'default',
      title: '✈️ 机票降价提醒',
      body: `${monitor.origin_name}→${monitor.dest_name} ${flightDate} ¥${newPrice} (目标 ¥${monitor.target_price})`,
      data: { monitorId: monitor.id, price: newPrice, flightDate },
      priority: 'high',
    }]);

    const status = tickets[0].status === 'ok' ? 'sent' : 'failed';
    await supabase.from('notification_log').insert({
      monitor_id: monitor.id,
      price: newPrice,
      target_price: monitor.target_price,
      flight_date: flightDate,
      status,
      error_msg: tickets[0].status === 'error' ? (tickets[0] as any).message : null,
    });

    console.log(`  [Notify] Sent! Status: ${status}`);

  } catch (err) {
    console.error(`  [Notify] Send error:`, err);
    await supabase.from('notification_log').insert({
      monitor_id: monitor.id,
      price: newPrice,
      target_price: monitor.target_price,
      flight_date: flightDate,
      status: 'error',
      error_msg: String(err),
    });
  }
}
