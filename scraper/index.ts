/**
 * 机票价格爬虫 - 用于 GitHub Actions 定时执行
 *
 * 流程：
 * 1. 从 Supabase 读取所有活跃监控
 * 2. 调用去哪儿爬虫查每个日期价格
 * 3. 存储价格到 Supabase
 * 4. 检测降价并发送推送通知
 */

import { createClient } from '@supabase/supabase-js';
import { scrapeQunar } from './qunar';
import { checkAndNotify } from './notify';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

interface Monitor {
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
  notify_enabled: boolean;
}

function generateDateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  const d = new Date(start);
  const endDate = new Date(end);
  while (d <= endDate) {
    dates.push(d.toISOString().split('T')[0]);
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

async function main() {
  console.log('[Crawl] Starting crawl at', new Date().toISOString());

  // 1. 读取所有活跃监控
  const { data: monitors, error } = await supabase
    .from('monitors')
    .select('*')
    .eq('is_active', true);

  if (error) {
    console.error('[Crawl] Failed to fetch monitors:', error);
    process.exit(1);
  }

  console.log(`[Crawl] Found ${monitors.length} active monitors`);
  let pricesFound = 0;
  let errors = 0;

  // 2. 遍历每个监控
  for (const monitor of monitors as Monitor[]) {
    const dates = generateDateRange(monitor.depart_date_start, monitor.depart_date_end);
    console.log(`[Crawl] Monitor ${monitor.id}: ${monitor.origin_name}→${monitor.dest_name}, ${dates.length} dates`);

    for (const flightDate of dates) {
      try {
        // 跳过最近 4 小时内已爬取过的日期
        const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
        const { data: recent } = await supabase
          .from('price_records')
          .select('id')
          .eq('monitor_id', monitor.id)
          .eq('flight_date', flightDate)
          .gte('crawled_at', fourHoursAgo)
          .limit(1);

        if (recent && recent.length > 0) {
          console.log(`  ${flightDate}: skipped (recently crawled)`);
          continue;
        }

        // 爬取去哪儿
        const result = await scrapeQunar({
          originCode: monitor.origin_code,
          destCode: monitor.dest_code,
          flightDate,
        });

        if (result) {
          // 存储价格
          const { error: insertError } = await supabase
            .from('price_records')
            .insert({
              monitor_id: monitor.id,
              source: 'qunar',
              flight_date: flightDate,
              price: result.price,
              airline: result.airline,
              flight_no: result.flightNo,
              departure_time: result.departureTime,
            });

          if (insertError) {
            console.error(`  ${flightDate}: insert error:`, insertError);
            errors++;
          } else {
            console.log(`  ${flightDate}: ¥${result.price} ${result.airline}`);
            pricesFound++;

            // 检测降价通知
            await checkAndNotify(monitor, result.price, flightDate);
          }
        } else {
          console.log(`  ${flightDate}: no results`);
        }

        // 请求间隔，避免被封
        await new Promise(r => setTimeout(r, 2000 + Math.random() * 3000));

      } catch (err) {
        errors++;
        console.error(`  ${flightDate}: error:`, err);
      }
    }
  }

  console.log(`[Crawl] Done. Prices: ${pricesFound}, Errors: ${errors}`);
}

main().catch((err) => {
  console.error('[Crawl] Fatal error:', err);
  process.exit(1);
});
