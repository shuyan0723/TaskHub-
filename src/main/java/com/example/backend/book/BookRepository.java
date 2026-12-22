package com.example.backend.book;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {

    Optional<Book> findBySourceAndSourceId(String source, String sourceId);

    boolean existsBySourceAndSourceId(String source, String sourceId);

    @Query(
            value = "SELECT b FROM Book b "
                    + "WHERE (:tag IS NULL OR EXISTS (SELECT 1 FROM b.tags t WHERE t.name = :tag)) "
                    + "AND (:language IS NULL OR LOWER(b.language) = :language) "
                    + "AND (:keyword IS NULL OR LOWER(b.title) LIKE LOWER(CONCAT('%', :keyword, '%')) "
                    + "OR EXISTS (SELECT 1 FROM b.authors a WHERE LOWER(a.name) LIKE LOWER(CONCAT('%', :keyword, '%')))) "
                    + "ORDER BY CASE WHEN LOWER(b.language) LIKE 'zh%' THEN 0 ELSE 1 END, b.id DESC",
            countQuery = "SELECT count(b) FROM Book b "
                    + "WHERE (:tag IS NULL OR EXISTS (SELECT 1 FROM b.tags t WHERE t.name = :tag)) "
                    + "AND (:language IS NULL OR LOWER(b.language) = :language) "
                    + "AND (:keyword IS NULL OR LOWER(b.title) LIKE LOWER(CONCAT('%', :keyword, '%')) "
                    + "OR EXISTS (SELECT 1 FROM b.authors a WHERE LOWER(a.name) LIKE LOWER(CONCAT('%', :keyword, '%'))))"
    )
    Page<Book> findHomeFeed(@Param("tag") String tag,
                            @Param("language") String language,
                            @Param("keyword") String keyword,
                            Pageable pageable);
}
