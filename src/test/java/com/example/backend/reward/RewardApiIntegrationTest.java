package com.example.backend.reward;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;

import com.example.backend.support.ApiIntegrationTestSupport;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RewardApiIntegrationTest extends ApiIntegrationTestSupport {

    @Test
    void readingEarnsCoinsAndCheckinIsDaily() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        mockMvc.perform(get("/api/rewards/summary")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coinBalance").value(0))
                .andExpect(jsonPath("$.data.dailyCoinLimit").value(300))
                .andExpect(jsonPath("$.data.coinsPerMinute").value(10))
                .andExpect(jsonPath("$.data.checkinReward").value(50))
                .andExpect(jsonPath("$.data.checkedInToday").value(false))
                .andExpect(jsonPath("$.data.checkinCalendar.length()").value(7));

        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":60}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.todayReadingSeconds").value(60))
                .andExpect(jsonPath("$.data.todayCoins").value(10))
                .andExpect(jsonPath("$.data.coinBalance").value(10));

        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":30}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.todayReadingSeconds").value(90))
                .andExpect(jsonPath("$.data.todayCoins").value(10));

        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":30}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.todayReadingSeconds").value(120))
                .andExpect(jsonPath("$.data.todayCoins").value(20))
                .andExpect(jsonPath("$.data.coinBalance").value(20));

        mockMvc.perform(post("/api/rewards/checkin")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.checkedInToday").value(true))
                .andExpect(jsonPath("$.data.checkinCalendar[6].checked").value(true))
                .andExpect(jsonPath("$.data.coinBalance").value(70))
                .andExpect(jsonPath("$.data.recentTransactions.length()").value(3));

        mockMvc.perform(post("/api/rewards/checkin")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(40900));

        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":601}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40001));
    }

    @Test
    void readingTasksCanBeClaimedAfterEnoughReading() throws Exception {
        String token = registerAndGetToken(uniqueUsername());
        String auth = "Bearer " + token;

        mockMvc.perform(post("/api/rewards/reading")
                        .header(HttpHeaders.AUTHORIZATION, auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seconds\":300}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.todayCoins").value(50))
                .andExpect(jsonPath("$.data.tasks[0].code").value("READ_5"))
                .andExpect(jsonPath("$.data.tasks[0].completed").value(true))
                .andExpect(jsonPath("$.data.tasks[0].claimed").value(false));

        mockMvc.perform(post("/api/rewards/tasks/READ_5/claim")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coinBalance").value(70))
                .andExpect(jsonPath("$.data.tasks[0].claimed").value(true));

        mockMvc.perform(post("/api/rewards/tasks/READ_5/claim")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(40900));

        mockMvc.perform(post("/api/rewards/tasks/READ_15/claim")
                        .header(HttpHeaders.AUTHORIZATION, auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(40000));
    }
}
