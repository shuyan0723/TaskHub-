-- 阅读进度记录到具体页码
ALTER TABLE reading_progress ADD COLUMN page_index INTEGER NOT NULL DEFAULT 0;
