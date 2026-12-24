package com.example.backend.mall;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MallProductSeederTest {

    @Mock
    private MallProductRepository productRepository;

    @InjectMocks
    private MallProductSeeder seeder;

    @Test
    void seedsAllNewDemoProductsWhenMissing() {
        when(productRepository.findAllByOrderBySortOrderAscIdAsc()).thenReturn(List.of());

        seeder.run(null);

        ArgumentCaptor<MallProduct> captor = ArgumentCaptor.forClass(MallProduct.class);
        verify(productRepository, times(6)).save(captor.capture());
        assertThat(captor.getAllValues())
                .extracting(MallProduct::getName)
                .containsExactly(
                        "阅读台灯", "听书月卡", "读书茶包礼盒",
                        "手账套装", "香薰蜡烛", "书店盲选书");
    }

    @Test
    void skipsDemoProductsThatAlreadyExist() {
        MallProduct existing = new MallProduct();
        existing.setName("阅读台灯");
        when(productRepository.findAllByOrderBySortOrderAscIdAsc()).thenReturn(List.of(existing));

        seeder.run(null);

        ArgumentCaptor<MallProduct> captor = ArgumentCaptor.forClass(MallProduct.class);
        verify(productRepository, times(5)).save(captor.capture());
        assertThat(captor.getAllValues())
                .extracting(MallProduct::getName)
                .doesNotContain("阅读台灯")
                .contains("听书月卡", "书店盲选书");
    }
}
