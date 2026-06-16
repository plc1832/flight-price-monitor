/**
 * 去哪儿网机票爬虫
 *
 * 目标页面：https://flight.qunar.com/
 *
 * 使用 Playwright + stealth 插件绕过反爬检测
 */

import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

// 注册 stealth 插件
chromium.use(StealthPlugin());

// 轮换 UA
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
];

interface ScrapeParams {
  originCode: string;   // e.g. 'BJS'
  destCode: string;     // e.g. 'SHA'
  flightDate: string;   // e.g. '2026-07-01'
}

interface ScrapeResult {
  price: number;
  airline: string;
  flightNo: string;
  departureTime: string;
}

let browserInstance: any = null;

async function getBrowser() {
  if (browserInstance?.isConnected()) return browserInstance;

  browserInstance = await chromium.launch({
    headless: true,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox',
    ],
  });
  return browserInstance;
}

export async function scrapeQunar(params: ScrapeParams): Promise<ScrapeResult | null> {
  const { originCode, destCode, flightDate } = params;

  const url = `https://flight.qunar.com/site/oneway_list.htm?fromCity=${originCode}&toCity=${destCode}&fromDate=${flightDate}`;

  const browser = await getBrowser();
  const ua = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
  const context = await browser.newContext({ userAgent: ua, locale: 'zh-CN' });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // 等结果列表加载
    try {
      await page.waitForSelector('.m-flight-list, .flight-list, [class*="flight-item"]', { timeout: 15000 });
    } catch {
      // 可能没有航班结果
      return null;
    }

    // 滚动触发懒加载
    await page.evaluate(() => window.scrollBy(0, 500));
    await page.waitForTimeout(1000 + Math.random() * 1000);

    // 提取所有航班价格
    const flights = await page.evaluate(() => {
      const results: Array<{ price: number; airline: string; flightNo: string; departureTime: string }> = [];

      // 尝试多种选择器适配去哪儿 DOM 结构
      const items = document.querySelectorAll(
        '.flight-item, .list-item, [class*="flight"], [class*="airline-item"], .m-flight-list li'
      );

      items.forEach((item) => {
        const el = item as HTMLElement;
        const text = el.textContent || '';

        // 找价格：匹配 ¥数字 或 ￥数字
        const priceMatch = text.match(/[¥￥]\s*(\d[\d,]*)/);
        if (!priceMatch) return;

        const price = parseInt(priceMatch[1].replace(/,/g, ''), 10);
        if (price < 50 || price > 50000) return;

        // 找航空公司名
        const airlineEl = el.querySelector('[class*="airline"], [class*="air"], .airline-name');
        const airline = airlineEl?.textContent?.trim() || '';

        // 找航班号
        const flightEl = el.querySelector('[class*="flight-num"], [class*="fn"], .flight-no');
        const flightNo = flightEl?.textContent?.trim() || '';

        // 找出发时间
        const timeEl = el.querySelector('[class*="time"], [class*="depart"], .dep-time');
        const departureTime = timeEl?.textContent?.trim() || '';

        results.push({ price, airline, flightNo, departureTime });
      });

      return results;
    });

    await context.close();

    if (flights.length === 0) return null;

    // 返回最低价
    const cheapest = flights.reduce((a, b) => (a.price < b.price ? a : b), flights[0]);
    return cheapest;

  } catch (err) {
    await context.close();
    console.error(`  [Qunar] Error scraping ${url}:`, err);
    return null;
  }
}
