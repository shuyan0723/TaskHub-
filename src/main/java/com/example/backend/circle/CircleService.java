package com.example.backend.circle;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.circle.dto.CircleCommentResponse;
import com.example.backend.circle.dto.CirclePostResponse;
import com.example.backend.circle.dto.CreateCommentRequest;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.common.PageResponse;
import com.example.backend.post.Post;
import com.example.backend.post.PostRepository;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Service
public class CircleService {

    private final PostRepository postRepository;
    private final PostCommentRepository postCommentRepository;
    private final UserRepository userRepository;

    public CircleService(PostRepository postRepository,
                         PostCommentRepository postCommentRepository,
                         UserRepository userRepository) {
        this.postRepository = postRepository;
        this.postCommentRepository = postCommentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<CirclePostResponse> listPosts(int page, int size) {
        if (page < 0 || size < 1 || size > 50) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "分页参数不合法");
        }
        Page<Post> posts = postRepository.findAll(
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<Post> content = posts.getContent();
        Map<Long, User> users = loadUsers(content.stream().map(Post::getUserId).collect(Collectors.toSet()));
        Map<Long, Long> commentCounts = countComments(content.stream().map(Post::getId).toList());
        return PageResponse.from(posts.map(post -> toResponse(
                post,
                users.get(post.getUserId()),
                commentCounts.getOrDefault(post.getId(), 0L)
        )));
    }

    @Transactional(readOnly = true)
    public CirclePostResponse getPost(Long postId) {
        Post post = requirePost(postId);
        User author = userRepository.findById(post.getUserId()).orElse(null);
        return toResponse(post, author, postCommentRepository.countByPostId(postId));
    }

    @Transactional(readOnly = true)
    public List<CircleCommentResponse> listComments(Long postId) {
        requirePost(postId);
        List<PostComment> comments = postCommentRepository.findByPostIdOrderByCreatedAtAsc(postId);
        Map<Long, User> users = loadUsers(comments.stream().map(PostComment::getUserId).collect(Collectors.toSet()));
        return comments.stream()
                .map(comment -> toResponse(comment, users.get(comment.getUserId())))
                .toList();
    }

    @Transactional
    public CircleCommentResponse addComment(Long userId, Long postId, CreateCommentRequest request) {
        requirePost(postId);
        String content = request.getContent() == null ? "" : request.getContent().trim();
        if (content.isEmpty()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "评论内容不能为空");
        }
        PostComment comment = new PostComment();
        comment.setPostId(postId);
        comment.setUserId(userId);
        comment.setContent(content);
        PostComment saved = postCommentRepository.saveAndFlush(comment);
        User author = userRepository.findById(userId).orElse(null);
        return toResponse(saved, author);
    }

    private Post requirePost(Long postId) {
        return postRepository.findById(postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "帖子不存在"));
    }

    private Map<Long, User> loadUsers(Collection<Long> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        return userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
    }

    private Map<Long, Long> countComments(Collection<Long> postIds) {
        if (postIds.isEmpty()) {
            return Map.of();
        }
        return postCommentRepository.countByPostIds(postIds).stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));
    }

    private CirclePostResponse toResponse(Post post, User author, long commentCount) {
        return new CirclePostResponse(
                post.getId(),
                post.getTitle(),
                post.getContent(),
                post.getUserId(),
                displayName(author),
                author == null ? null : author.getAvatarUrl(),
                post.getCreatedAt(),
                post.getUpdatedAt(),
                commentCount
        );
    }

    private CircleCommentResponse toResponse(PostComment comment, User author) {
        return new CircleCommentResponse(
                comment.getId(),
                comment.getPostId(),
                comment.getContent(),
                comment.getUserId(),
                displayName(author),
                author == null ? null : author.getAvatarUrl(),
                comment.getCreatedAt()
        );
    }

    private String displayName(User user) {
        if (user == null) {
            return "读者";
        }
        String nickname = user.getNickname();
        if (nickname != null && !nickname.isBlank()) {
            return nickname.trim();
        }
        return user.getUsername();
    }
}
