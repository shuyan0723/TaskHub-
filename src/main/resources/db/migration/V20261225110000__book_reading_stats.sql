-- 按书统计阅读时长和阅读金币
CREATE TABLE book_reading_stats (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id         BIGINT      NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    reading_seconds BIGINT      NOT NULL DEFAULT 0,
    coins_earned    BIGINT      NOT NULL DEFAULT 0,
    last_read_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_book_reading_stats_user_book UNIQUE (user_id, book_id)
);

CREATE INDEX idx_book_reading_stats_user_last
    ON book_reading_stats (user_id, last_read_at DESC);

-- 记录用户当前正在阅读的书，用于把阅读奖励归属到具体作品
CREATE TABLE reading_active_books (
    user_id    BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    book_id    BIGINT      NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
