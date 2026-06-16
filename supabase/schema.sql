-- 机票比价App - Supabase 数据库建表语句
-- 在 Supabase SQL Editor 中执行此文件

-- 设备注册表（推送token）
CREATE TABLE IF NOT EXISTS devices (
    id          SERIAL PRIMARY KEY,
    push_token  TEXT UNIQUE NOT NULL,
    device_name TEXT,
    platform    TEXT DEFAULT 'android',
    is_active   BOOLEAN DEFAULT true,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);

-- 监控任务表
CREATE TABLE IF NOT EXISTS monitors (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id        INTEGER NOT NULL REFERENCES devices(id),
    origin_code      TEXT NOT NULL,
    origin_name      TEXT NOT NULL,
    dest_code        TEXT NOT NULL,
    dest_name        TEXT NOT NULL,
    depart_date_start DATE NOT NULL,
    depart_date_end  DATE NOT NULL,
    target_price     NUMERIC NOT NULL,
    lowest_seen_price NUMERIC,
    lowest_seen_date DATE,
    is_active        BOOLEAN DEFAULT true,
    notify_enabled   BOOLEAN DEFAULT true,
    created_at       TIMESTAMPTZ DEFAULT now(),
    updated_at       TIMESTAMPTZ DEFAULT now()
);

-- 价格记录表（每次爬取记录）
CREATE TABLE IF NOT EXISTS price_records (
    id             SERIAL PRIMARY KEY,
    monitor_id     UUID NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
    source         TEXT NOT NULL DEFAULT 'qunar',
    flight_date    DATE NOT NULL,
    price          NUMERIC NOT NULL,
    airline        TEXT,
    flight_no      TEXT,
    departure_time TEXT,
    crawled_at     TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_price_records_monitor ON price_records(monitor_id, flight_date);
CREATE INDEX idx_price_records_date ON price_records(monitor_id, flight_date, crawled_at);

-- 通知日志（防重复推送）
CREATE TABLE IF NOT EXISTS notification_log (
    id            SERIAL PRIMARY KEY,
    monitor_id    UUID NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
    price         NUMERIC NOT NULL,
    target_price  NUMERIC NOT NULL,
    flight_date   DATE NOT NULL,
    status        TEXT DEFAULT 'sent',
    error_msg     TEXT,
    sent_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notification_log_monitor ON notification_log(monitor_id, sent_at);

-- 价格历史查询视图
CREATE OR REPLACE VIEW latest_prices AS
SELECT DISTINCT ON (p.monitor_id, p.flight_date)
    p.monitor_id,
    p.flight_date,
    p.price,
    p.airline,
    p.source,
    p.crawled_at
FROM price_records p
ORDER BY p.monitor_id, p.flight_date, p.crawled_at DESC;
