package com.example.backend.mall;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MallApiIntegrationTest extends ApiIntegrationTestSupport {

    @Autowired
    private MallProductRepository productRepository;

    @Test
    void canUseCoinsToBuyMallProduct() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        MallProduct product = new MallProduct();
        product.setName("测试商品");
        product.setDescription("测试商品");
        product.setCategory("图书");
        product.setPriceCents(600);
        product.setMaxCoins(1000);
        product.setIcon("book-open-page-variant-outline");
        product.setColor("#2563eb");
        product.setSortOrder(1);
        product = productRepository.saveAndFlush(product);

        mockMvc.perform(post("/api/rewards/checkin")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coinBalance").value(50));

        String products = mockMvc.perform(get("/api/mall/products")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andReturn()
                .getResponse()
                .getContentAsString();
        long productId = objectMapper.readTree(products).path("data").get(0).path("id").asLong();
        org.assertj.core.api.Assertions.assertThat(productId).isEqualTo(product.getId());

        mockMvc.perform(post("/api/mall/orders")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":" + productId + ",\"coinsToUse\":50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coinsUsed").value(50))
                .andExpect(jsonPath("$.data.cashPaidCents").value(595))
                .andExpect(jsonPath("$.data.status").value("PAID"));

        mockMvc.perform(get("/api/mall/orders")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].coinsUsed").value(50));

        mockMvc.perform(get("/api/rewards/summary")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coinBalance").value(0))
                .andExpect(jsonPath("$.data.recentTransactions[0].type").value("MALL_ORDER"))
                .andExpect(jsonPath("$.data.recentTransactions[0].amount").value(-50));

        mockMvc.perform(post("/api/mall/orders")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":" + productId + ",\"coinsToUse\":10}"))
                .andExpect(status().isBadRequest());
    }
}
