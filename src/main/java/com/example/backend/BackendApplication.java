package com.example.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 应用的唯一入口。
 *
 * @SpringBootApplication 是三个注解的组合：
 *   1. @SpringBootConfiguration —— 声明这是一个配置类
 *   2. @EnableAutoConfiguration —— 打开自动配置（根据 classpath 里的 jar 推断要装配什么）
 *   3. @ComponentScan          —— 扫描本包及子包下的 @Component/@Service/@RestController
 */
@SpringBootApplication
public class BackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }
}
