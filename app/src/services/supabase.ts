import { createClient } from '@supabase/supabase-js';

// 替换为你的 Supabase 项目 URL 和 anon key
// 在 Supabase Dashboard > Settings > API 中找到
const SUPABASE_URL = 'https://hrkyosegckkbkjhwegux.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_QTLDvw10L4i1yQeIXKGEpQ_FpNcg0HJ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
