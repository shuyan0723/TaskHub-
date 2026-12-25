package com.example.backend.booktest;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.book.Book;

public interface BookTestBookRepository extends JpaRepository<Book, Long> {

    List<Book> findTop5ByTitleContainingIgnoreCaseOrderByIdAsc(String keyword);

    List<Book> findTop20ByLanguageOrderByIdAsc(String language);
}
