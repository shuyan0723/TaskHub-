package com.example.backend.user;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.book.Book;
import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.shelf.ShelfItem;
import com.example.backend.shelf.ShelfItemRepository;
import com.example.backend.shelf.ShelfStatus;

/**
 * 根据用户书架里的阅读喜好生成 AI 头像提示词。
 */
@Service
public class AvatarPromptService {

    private static final int MAX_TAGS = 5;
    private static final int MAX_AUTHORS = 2;
    private static final int MAX_NAME_LENGTH = 30;
    private static final int MAX_CUSTOM_PROMPT_LENGTH = 200;
    private static final List<String> SCENE_MOTIFS = List.of(
            "窗边的暖黄台灯与摊开的书页",
            "洒满星光的夜空与远处的书塔",
            "安静的书房一角与冒着热气的茶杯",
            "被绿植和花朵环绕的阅读时光",
            "海风吹拂的露台与手中的旧书",
            "雨天的窗棂与柔和的室内灯光",
            "森林中的小木屋与成排的书架",
            "清晨的花园与一本正在翻开的书"
    );

    private final ShelfItemRepository shelfItemRepository;

    public AvatarPromptService(ShelfItemRepository shelfItemRepository) {
        this.shelfItemRepository = shelfItemRepository;
    }

    /**
     * 书架中正在读和已读完的书权重更高，想读的书权重较低。
     * 汇总高频标签和作者，拼成适合图片模型的提示词。
     * 如果用户提供了自定义提示词，则优先使用用户描述，并补充头像构图要求。
     */
    @Transactional(readOnly = true)
    public String buildPrompt(Long userId, String customPrompt) {
        if (customPrompt != null && !customPrompt.isBlank()) {
            return buildCustomPrompt(customPrompt.trim());
        }

        List<ShelfItem> items = shelfItemRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        Map<String, Integer> tagWeights = new LinkedHashMap<>();
        Map<String, Integer> authorWeights = new LinkedHashMap<>();

        for (ShelfItem item : items) {
            Book book = item.getBook();
            if (book == null) {
                continue;
            }
            int weight = item.getStatus() == ShelfStatus.WANT_TO_READ ? 1 : 3;
            for (String tag : book.getTags().stream().map(t -> t.getName()).toList()) {
                addWeight(tagWeights, tag, weight);
            }
            for (String author : book.getAuthors().stream().map(a -> a.getName()).toList()) {
                addWeight(authorWeights, author, weight);
            }
        }

        List<String> tags = topNames(tagWeights, MAX_TAGS);
        List<String> authors = topNames(authorWeights, MAX_AUTHORS);
        String motif = SCENE_MOTIFS.get(ThreadLocalRandom.current().nextInt(SCENE_MOTIFS.size()));

        StringBuilder prompt = new StringBuilder();
        prompt.append("为一位热爱阅读的用户创作一张 1:1 的圆形头像，扁平插画风格，")
                .append("温暖柔和的配色，主体居中，背景简洁，画面精致，无文字，无水印。");
        if (!tags.isEmpty()) {
            prompt.append("用户的阅读主题偏好：").append(String.join("、", tags)).append("。");
        }
        if (!authors.isEmpty()) {
            prompt.append("用户喜欢的作家：").append(String.join("、", authors))
                    .append("，用画面氛围体现这些作品的风格，不要出现真实人物肖像。");
        }
        prompt.append("画面意象：").append(motif).append("。");
        if (tags.isEmpty() && authors.isEmpty()) {
            prompt.append("主体是一位安静读书的读者和一本打开的书，周围有柔和的灯光。");
        } else {
            prompt.append("把书籍元素与上述阅读偏好自然融合进头像主体，营造安静、治愈的氛围。");
        }
        return prompt.toString();
    }

    private String buildCustomPrompt(String customPrompt) {
        if (customPrompt.length() > MAX_CUSTOM_PROMPT_LENGTH) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "头像提示词不能超过 200 字");
        }
        return "根据以下用户描述创作一张 1:1 的圆形个人头像，主体居中，背景简洁，画面适合裁切成圆形，"
                + "画面精致，无文字，无水印。用户描述：" + customPrompt + "。";
    }

    private void addWeight(Map<String, Integer> weights, String rawName, int weight) {
        if (rawName == null) {
            return;
        }
        String name = rawName.trim();
        if (name.isEmpty()) {
            return;
        }
        if (name.length() > MAX_NAME_LENGTH) {
            name = name.substring(0, MAX_NAME_LENGTH);
        }
        weights.merge(name, weight, Integer::sum);
    }

    private List<String> topNames(Map<String, Integer> weights, int limit) {
        List<Map.Entry<String, Integer>> entries = new ArrayList<>(weights.entrySet());
        entries.sort(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder())
                .thenComparing(Map.Entry.comparingByKey()));
        List<String> names = new ArrayList<>();
        for (Map.Entry<String, Integer> entry : entries) {
            if (names.size() >= limit) {
                break;
            }
            names.add(entry.getKey());
        }
        return names;
    }
}
