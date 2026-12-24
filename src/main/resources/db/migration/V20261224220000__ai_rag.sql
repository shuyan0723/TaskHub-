-- AI RAG: 启用 pgvector，并复用 chapter_chunks 保存章节切块的向量。
-- 需要数据库超级用户预先执行：CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE chapter_chunks
    ADD COLUMN IF NOT EXISTS book_id BIGINT,
    ADD COLUMN IF NOT EXISTS embedding vector(1536),
    ADD COLUMN IF NOT EXISTS embedding_model VARCHAR(64),
    ADD COLUMN IF NOT EXISTS content_hash VARCHAR(64),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_chapter_chunks_book ON chapter_chunks (book_id);
CREATE INDEX IF NOT EXISTS idx_chapter_chunks_embedding_hnsw
    ON chapter_chunks USING hnsw (embedding vector_cosine_ops);

ALTER TABLE ai_conversations
    ADD COLUMN IF NOT EXISTS active_book_id BIGINT;
