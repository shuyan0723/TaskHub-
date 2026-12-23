package com.example.backend.post;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.post.dto.CreatePostRequest;
import com.example.backend.post.dto.PostResponse;

@Service
public class PostService {

    private final PostRepository postRepository;

    public PostService(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    @Transactional
    public PostResponse create(Long userId, CreatePostRequest request) {
        Post post = new Post();
        post.setUserId(userId);
        post.setTitle(request.getTitle().trim());
        post.setContent(request.getContent().trim());
        return PostResponse.from(postRepository.saveAndFlush(post));
    }

    @Transactional(readOnly = true)
    public List<PostResponse> myPosts(Long userId) {
        return postRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(PostResponse::from)
                .toList();
    }
}
