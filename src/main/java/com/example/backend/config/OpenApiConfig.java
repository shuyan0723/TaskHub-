package com.example.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;

/**
 * Swagger / OpenAPI 文档配置。
 *
 * 在 Swagger UI 里点 Authorize，填入登录接口返回的 token 即可调用需要登录的接口。
 */
@Configuration
public class OpenApiConfig {

    public static final String BEARER_AUTH = "bearerAuth";

    @Bean
    public OpenAPI bookHubOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("BookHub API")
                        .version("1.0.0")
                        .description("BookHub 阅读 App 后端接口。除注册、登录、Swagger 和健康检查外，接口都需要 Bearer JWT。"))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}
