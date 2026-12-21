package com.example.backend.task;

import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Path;

/**
 * 任务的动态查询条件（JPA Criteria）。
 *
 * - filter：用户归属 + 状态 + 优先级 + 关键词（标题/描述模糊匹配，大小写不敏感）
 * - orderedBy：排序白名单；priority 用 CASE 转换成 HIGH=3 / MEDIUM=2 / LOW=1 再排序，
 *   否则按枚举字符串排序会得到 HIGH/LOW/MEDIUM 这种没有业务含义的顺序。
 */
public final class TaskSpecifications {

    private static final Set<String> SORTABLE_FIELDS =
            Set.of("createdAt", "updatedAt", "dueDate", "title", "priority");

    private TaskSpecifications() {
    }

    public static boolean isSortable(String field) {
        return SORTABLE_FIELDS.contains(field);
    }

    public static Specification<Task> filter(Long userId, TaskStatus status, TaskPriority priority, String keyword) {
        return belongsTo(userId)
                .and(hasStatus(status))
                .and(hasPriority(priority))
                .and(keywordContains(keyword));
    }

    /** 管理员查询：userId 为空表示不限制用户，其它筛选条件与普通查询一致 */
    public static Specification<Task> filterForAdmin(Long userId, TaskStatus status, TaskPriority priority,
                                                     String keyword) {
        Specification<Task> spec = (root, query, cb) -> cb.conjunction();
        if (userId != null) {
            spec = spec.and(belongsTo(userId));
        }
        return spec.and(hasStatus(status))
                .and(hasPriority(priority))
                .and(keywordContains(keyword));
    }

    private static Specification<Task> belongsTo(Long userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    private static Specification<Task> hasStatus(TaskStatus status) {
        return (root, query, cb) -> status == null
                ? cb.conjunction()
                : cb.equal(root.get("status"), status);
    }

    private static Specification<Task> hasPriority(TaskPriority priority) {
        return (root, query, cb) -> priority == null
                ? cb.conjunction()
                : cb.equal(root.get("priority"), priority);
    }

    private static Specification<Task> keywordContains(String keyword) {
        return (root, query, cb) -> {
            if (keyword == null || keyword.isBlank()) {
                return cb.conjunction();
            }
            String normalized = keyword.trim().toLowerCase();
            String pattern = "%" + escapeLike(normalized) + "%";
            Path<String> title = root.get("title");
            Path<String> description = root.get("description");
            return cb.or(
                    cb.like(cb.lower(title), pattern, '\\'),
                    cb.like(cb.lower(description), pattern, '\\')
            );
        };
    }

    /** 把用户输入里的 LIKE 通配符转义，避免输入 % 或 _ 时匹配到所有记录 */
    private static String escapeLike(String input) {
        return input
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    public static Specification<Task> orderedBy(String sortBy, Sort.Direction direction) {
        return (root, query, cb) -> {
            // count 查询不需要排序（而且 CriteriaQuery<Long> 加 order by 会带来问题）
            if (query.getResultType() == Long.class || query.getResultType() == long.class) {
                return cb.conjunction();
            }

            Order primary;
            if ("priority".equals(sortBy)) {
                Expression<Integer> rank = cb.<Integer>selectCase()
                        .when(cb.equal(root.get("priority"), TaskPriority.HIGH), 3)
                        .when(cb.equal(root.get("priority"), TaskPriority.MEDIUM), 2)
                        .otherwise(1);
                primary = direction.isAscending() ? cb.asc(rank) : cb.desc(rank);
            } else {
                primary = direction.isAscending() ? cb.asc(root.get(sortBy)) : cb.desc(root.get(sortBy));
            }

            // 次级排序用 id 倒序，保证分页结果稳定
            query.orderBy(primary, cb.desc(root.get("id")));
            return cb.conjunction();
        };
    }
}
