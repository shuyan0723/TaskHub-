-- 我的小说：作品、章节和读者点赞
CREATE TABLE novels (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        VARCHAR(120) NOT NULL,
    genre        VARCHAR(30)  NOT NULL DEFAULT '其他',
    synopsis     TEXT,
    status       VARCHAR(20)  NOT NULL DEFAULT 'ONGOING',
    cover_color  VARCHAR(20)  NOT NULL DEFAULT 'blue',
    view_count   BIGINT       NOT NULL DEFAULT 0,
    like_count   BIGINT       NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_novels_user_updated ON novels (user_id, updated_at DESC);

CREATE TABLE novel_chapters (
    id            BIGSERIAL PRIMARY KEY,
    novel_id      BIGINT       NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    title         VARCHAR(120) NOT NULL,
    content       TEXT         NOT NULL DEFAULT '',
    chapter_index INT          NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    word_count    INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_novel_chapters_novel_index ON novel_chapters (novel_id, chapter_index);

CREATE TABLE novel_likes (
    id         BIGSERIAL PRIMARY KEY,
    novel_id   BIGINT      NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_novel_likes_novel_user UNIQUE (novel_id, user_id)
);
