package com.example.backend.mall;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 福利商城演示商品补全器。
 *
 * <p>历史商品由 Flyway 迁移写入；这里只补充新增的演示商品，并按商品名幂等跳过已存在项。
 * 不在测试 profile 中运行，避免影响集成测试对商品数量的断言。</p>
 */
@Component
@Profile("!test")
public class MallProductSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MallProductSeeder.class);

    private static final List<ProductSeed> SEEDS = List.of(
            new ProductSeed("阅读台灯", "可调光暖色阅读台灯，照亮每一页夜读时光。",
                    "生活", 8900, 8000, "lamp-outline", "#f59e0b", 7),
            new ProductSeed("听书月卡", "30 天畅听精选有声书与共读栏目（演示会员权益）。",
                    "会员", 1500, 1500, "headphones", "#0f766e", 8),
            new ProductSeed("读书茶包礼盒", "四款温和茶包配一本小册子，给阅读加一点香气。",
                    "生活", 3600, 3000, "tea-outline", "#047857", 9),
            new ProductSeed("手账套装", "方格手账本、贴纸与胶带组合，记录每一次阅读灵感。",
                    "文创", 4500, 3500, "notebook-edit-outline", "#c2410c", 10),
            new ProductSeed("香薰蜡烛", "木质调香薰蜡烛，适合伴读和夜间放松。",
                    "生活", 3200, 2500, "candle", "#be185d", 11),
            new ProductSeed("书店盲选书", "由书店编辑随机挑选一本好书，给下一次阅读一点惊喜。",
                    "图书", 6800, 5000, "book-open-variant", "#7c3aed", 12)
    );

    private final MallProductRepository productRepository;

    public MallProductSeeder(MallProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Set<String> existingNames = new HashSet<>();
        for (MallProduct product : productRepository.findAllByOrderBySortOrderAscIdAsc()) {
            existingNames.add(product.getName());
        }

        int inserted = 0;
        for (ProductSeed seed : SEEDS) {
            if (existingNames.contains(seed.name())) {
                continue;
            }
            MallProduct product = new MallProduct();
            product.setName(seed.name());
            product.setDescription(seed.description());
            product.setCategory(seed.category());
            product.setPriceCents(seed.priceCents());
            product.setMaxCoins(seed.maxCoins());
            product.setIcon(seed.icon());
            product.setColor(seed.color());
            product.setSortOrder(seed.sortOrder());
            productRepository.save(product);
            existingNames.add(seed.name());
            inserted++;
        }

        if (inserted > 0) {
            log.info("Mall demo products seeded: {}", inserted);
        }
    }

    private record ProductSeed(String name,
                               String description,
                               String category,
                               int priceCents,
                               long maxCoins,
                               String icon,
                               String color,
                               int sortOrder) {
    }
}
