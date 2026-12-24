-- 福利商城：补充更多演示商品（幂等，避免与已有演示数据重复）
INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '阅读台灯', '可调光暖色阅读台灯，照亮每一页夜读时光。', '生活', 8900, 8000, 'lamp-outline', '#f59e0b', 7
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '阅读台灯');

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '听书月卡', '30 天畅听精选有声书与共读栏目（演示会员权益）。', '会员', 1500, 1500, 'headphones', '#0f766e', 8
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '听书月卡');

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '读书茶包礼盒', '四款温和茶包配一本小册子，给阅读加一点香气。', '生活', 3600, 3000, 'tea-outline', '#047857', 9
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '读书茶包礼盒');

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '手账套装', '方格手账本、贴纸与胶带组合，记录每一次阅读灵感。', '文创', 4500, 3500, 'notebook-edit-outline', '#c2410c', 10
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '手账套装');

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '香薰蜡烛', '木质调香薰蜡烛，适合伴读和夜间放松。', '生活', 3200, 2500, 'candle', '#be185d', 11
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '香薰蜡烛');

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order)
SELECT '书店盲选书', '由书店编辑随机挑选一本好书，给下一次阅读一点惊喜。', '图书', 6800, 5000, 'book-open-variant', '#7c3aed', 12
WHERE NOT EXISTS (SELECT 1 FROM mall_products WHERE name = '书店盲选书');
