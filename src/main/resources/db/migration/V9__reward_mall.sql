-- 福利商城：商品与订单（演示支付，金币按 1000 金币 = 1 元抵扣）
CREATE TABLE mall_products (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    description   VARCHAR(500),
    category      VARCHAR(50)  NOT NULL,
    price_cents   INTEGER      NOT NULL CHECK (price_cents > 0),
    max_coins     BIGINT       NOT NULL DEFAULT 0 CHECK (max_coins >= 0),
    icon          VARCHAR(80)  NOT NULL,
    color         VARCHAR(20)  NOT NULL,
    sort_order    INTEGER      NOT NULL DEFAULT 0
);

CREATE TABLE mall_orders (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id      BIGINT       NOT NULL REFERENCES mall_products(id),
    product_name    VARCHAR(120) NOT NULL,
    product_icon    VARCHAR(80)  NOT NULL,
    product_color   VARCHAR(20)  NOT NULL,
    category        VARCHAR(50)  NOT NULL,
    price_cents     INTEGER      NOT NULL CHECK (price_cents > 0),
    coins_used      BIGINT       NOT NULL DEFAULT 0 CHECK (coins_used >= 0),
    cash_paid_cents INTEGER      NOT NULL CHECK (cash_paid_cents >= 0),
    status          VARCHAR(20)  NOT NULL DEFAULT 'PAID',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_mall_orders_user_created ON mall_orders (user_id, created_at DESC);

INSERT INTO mall_products (name, description, category, price_cents, max_coins, icon, color, sort_order) VALUES
('电子书兑换券', '热门公版书电子兑换券，可在书单中挑选一本带走。', '图书', 600, 1000, 'book-open-page-variant-outline', '#2563eb', 1),
('精装读书笔记本', '布面精装阅读手账，记录你的每一次阅读灵感。', '文创', 2990, 3000, 'notebook-outline', '#b45309', 2),
('包月阅读会员', '解锁更舒适的连续阅读体验（演示会员权益）。', '会员', 1800, 2000, 'crown-outline', '#7c3aed', 3),
('古风书签套装', '一套四枚古风书签，适合搭配经典文学阅读。', '文创', 1200, 1200, 'bookmark-outline', '#be185d', 4),
('帆布书袋', '简约帆布书袋，日常通勤和小开本书都能装。', '生活', 3900, 5000, 'bag-personal-outline', '#047857', 5),
('咖啡兑换券', '阅读间隙的一杯咖啡，给专注时光加点温度。', '生活', 2000, 3000, 'coffee-outline', '#c2410c', 6);
