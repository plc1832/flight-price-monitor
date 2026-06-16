import { supabase } from './supabase';

// ---- 监控任务 CRUD ----

export interface Monitor {
  id: string;
  device_id: number;
  origin_code: string;
  origin_name: string;
  dest_code: string;
  dest_name: string;
  depart_date_start: string;
  depart_date_end: string;
  target_price: number;
  lowest_seen_price: number | null;
  lowest_seen_date: string | null;
  is_active: boolean;
  notify_enabled: boolean;
  created_at: string;
}

export interface PriceRecord {
  flight_date: string;
  price: number;
  airline: string;
  source: string;
  crawled_at: string;
}

// 获取设备所有监控
export async function getMonitors(deviceId: number): Promise<Monitor[]> {
  const { data, error } = await supabase
    .from('monitors')
    .select('*')
    .eq('device_id', deviceId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// 创建监控
export async function createMonitor(monitor: Partial<Monitor>) {
  const { data, error } = await supabase
    .from('monitors')
    .insert(monitor)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// 更新监控
export async function updateMonitor(id: string, updates: Partial<Monitor>) {
  const { error } = await supabase
    .from('monitors')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

// 删除监控
export async function deleteMonitor(id: string) {
  const { error } = await supabase
    .from('monitors')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// 获取价格历史
export async function getPriceHistory(monitorId: string): Promise<PriceRecord[]> {
  const { data, error } = await supabase
    .from('price_records')
    .select('flight_date, price, airline, source, crawled_at')
    .eq('monitor_id', monitorId)
    .order('crawled_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return data || [];
}

// 获取设备推送 token（本地缓存）
let cachedDeviceId: number | null = null;

export async function getDeviceId(pushToken: string): Promise<number | null> {
  if (cachedDeviceId) return cachedDeviceId;

  const { data } = await supabase
    .from('devices')
    .select('id')
    .eq('push_token', pushToken)
    .single();

  if (data) {
    cachedDeviceId = data.id;
    return data.id;
  }
  return null;
}
