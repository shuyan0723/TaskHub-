package com.example.backend.readingstats;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReadingActiveBookRepository extends JpaRepository<ReadingActiveBook, Long> {
}
