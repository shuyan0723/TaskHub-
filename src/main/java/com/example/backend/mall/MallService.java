package com.example.backend.mall;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.mall.dto.MallOrderResponse;
import com.example.backend.mall.dto.MallProductResponse;
import com.example.backend.reward.CoinTransaction;
import com.example.backend.reward.CoinTransactionRepository;
import com.example.backend.reward.UserWallet;
import com.example.backend.reward.UserWalletRepository;

@Service
public class MallService {

    private static final long COINS_PER_CENT = 10;

    private final MallProductRepository productRepository;
    private final MallOrderRepository orderRepository;
    private final UserWalletRepository walletRepository;
    private final CoinTransactionRepository transactionRepository;

    public MallService(MallProductRepository productRepository,
                       MallOrderRepository orderRepository,
                       UserWalletRepository walletRepository,
                       CoinTransactionRepository transactionRepository) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public List<MallProductResponse> products() {
        return productRepository.findAllByOrderBySortOrderAscIdAsc().stream()
                .map(this::toProductResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MallOrderResponse> orders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toOrderResponse)
                .toList();
    }

    @Transactional
    public MallOrderResponse createOrder(Long userId, Long productId, Long coinsInput) {
        MallProduct product = productRepository.findById(productId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "商品不存在"));
        long coinsToUse = coinsInput == null ? 0 : coinsInput;
        if (coinsToUse < 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "金币抵扣数量不能小于 0");
        }
        if (coinsToUse % COINS_PER_CENT != 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "金币抵扣数量需为 10 的整数倍");
        }
        if (coinsToUse > product.getMaxCoins()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "超过该商品的金币抵扣上限");
        }
        if (coinsToUse / COINS_PER_CENT > product.getPriceCents()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "金币抵扣不能超过商品价格");
        }

        UserWallet wallet = walletRepository.findById(userId).orElseGet(() -> {
            UserWallet created = new UserWallet();
            created.setUserId(userId);
            created.setCoinBalance(0);
            created.setTotalEarned(0);
            return created;
        });
        if (wallet.getCoinBalance() < coinsToUse) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "金币余额不足");
        }

        wallet.setCoinBalance(wallet.getCoinBalance() - coinsToUse);
        walletRepository.save(wallet);

        int discountCents = (int) (coinsToUse / COINS_PER_CENT);
        int cashPaidCents = product.getPriceCents() - discountCents;

        MallOrder order = new MallOrder();
        order.setUserId(userId);
        order.setProductId(product.getId());
        order.setProductName(product.getName());
        order.setProductIcon(product.getIcon());
        order.setProductColor(product.getColor());
        order.setCategory(product.getCategory());
        order.setPriceCents(product.getPriceCents());
        order.setCoinsUsed(coinsToUse);
        order.setCashPaidCents(cashPaidCents);
        order.setStatus("PAID");
        MallOrder saved = orderRepository.saveAndFlush(order);

        if (coinsToUse > 0) {
            CoinTransaction transaction = new CoinTransaction();
            transaction.setUserId(userId);
            transaction.setAmount(-coinsToUse);
            transaction.setType("MALL_ORDER");
            transaction.setDescription("福利商城：" + product.getName());
            transactionRepository.save(transaction);
        }
        return toOrderResponse(saved);
    }

    private MallProductResponse toProductResponse(MallProduct product) {
        return new MallProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getCategory(),
                product.getPriceCents(),
                product.getMaxCoins(),
                product.getIcon(),
                product.getColor()
        );
    }

    private MallOrderResponse toOrderResponse(MallOrder order) {
        return new MallOrderResponse(
                order.getId(),
                order.getProductId(),
                order.getProductName(),
                order.getProductIcon(),
                order.getProductColor(),
                order.getCategory(),
                order.getPriceCents(),
                order.getCoinsUsed(),
                order.getCashPaidCents(),
                order.getStatus(),
                order.getCreatedAt()
        );
    }
}
