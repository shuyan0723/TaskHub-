-- V2：BookHub 书籍、作者、标签、章节、章节切块

CREATE TABLE authors (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    CONSTRAINT uk_authors_name UNIQUE (name)
);

CREATE TABLE books (
    id          BIGSERIAL PRIMARY KEY,
    title       VARCHAR(255) NOT NULL,
    description TEXT,
    cover_url   VARCHAR(500),
    language    VARCHAR(20),
    word_count  INTEGER,
    source      VARCHAR(50),
    source_id   VARCHAR(64),
    source_url  VARCHAR(500),
    license     VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uk_books_source UNIQUE (source, source_id)
);

CREATE INDEX idx_books_title ON books (title);
CREATE INDEX idx_books_language ON books (language);
CREATE INDEX idx_books_created_at ON books (created_at);

CREATE TABLE book_authors (
    book_id   BIGINT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES authors (id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, author_id)
);
CREATE INDEX idx_book_authors_author ON book_authors (author_id);

CREATE TABLE tags (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    CONSTRAINT uk_tags_name UNIQUE (name)
);

CREATE TABLE book_tags (
    book_id BIGINT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    tag_id  BIGINT NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, tag_id)
);
CREATE INDEX idx_book_tags_tag ON book_tags (tag_id);

CREATE TABLE chapters (
    id            BIGSERIAL PRIMARY KEY,
    book_id       BIGINT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    chapter_index INTEGER NOT NULL,
    title         VARCHAR(255),
    word_count    INTEGER,
    file_path     VARCHAR(500) NOT NULL,
    CONSTRAINT uk_chapters_book_index UNIQUE (book_id, chapter_index)
);
CREATE INDEX idx_chapters_book ON chapters (book_id);

CREATE TABLE chapter_chunks (
    id          BIGSERIAL PRIMARY KEY,
    chapter_id  BIGINT NOT NULL REFERENCES chapters (id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    text        TEXT NOT NULL,
    char_count  INTEGER,
    CONSTRAINT uk_chapter_chunks UNIQUE (chapter_id, chunk_index)
);
CREATE INDEX idx_chapter_chunks_chapter ON chapter_chunks (chapter_id);
