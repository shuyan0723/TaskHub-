package com.example.backend.reward;

import static java.math.RoundingMode.HALF_UP;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.BusinessException;
import com.example.backend.common.ErrorCode;
import com.example.backend.reward.dto.CoinTransactionResponse;
import com.example.backend.reward.dto.CheckinDayResponse;
import com.example.backend.reward.dto.RewardTaskResponse;
import com.example.backend.reward.dto.RewardSummaryResponse;

/**
 * 阅读奖励：当前用「金币」做演示，暂不接真实支付/提现。
 * 规则：每阅读 1 分钟 +10 金币，每天最多 300 金币（30 分钟）；每天签到 +50 金币。
 */
@Service
public class RewardService {

    public static final long COINS_PER_MINUTE = 10;
    public static final long DAILY_COIN_LIMIT = 300;
    public static final long CHECKIN_REWARD = 50;
    public static final long COINS_PER_YUAN = 1000;
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    private static final int MAX_HEARTBEAT_SECONDS = 600;
    private static final String TYPE_READING = "READING";
    private static final String TYPE_CHECKIN = "CHECKIN";
    private static final List<TaskDefinition> TASKS = List.of(
            new TaskDefinition("READ_5", "累计阅读 5 分钟", 300, 20),
            new TaskDefinition("READ_15", "累计阅读 15 分钟", 900, 50),
            new TaskDefinition("READ_30", "累计阅读 30 分钟", 1800, 100)
    );

    private final UserWalletRepository walletRepository;
    private final ReadingDailyRepository readingDailyRepository;
    private final CoinTransactionRepository transactionRepository;

    public RewardService(UserWalletRepository walletRepository,
                         ReadingDailyRepository readingDailyRepository,
                         CoinTransactionRepository transactionRepository) {
        this.walletRepository = walletRepository;
        this.readingDailyRepository = readingDailyRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public RewardSummaryResponse summary(Long userId) {
        UserWallet wallet = getOrCreateWallet(userId);
        ReadingDaily daily = readingDailyRepository
                .findByUserIdAndReadingDate(userId, LocalDate.now(ZONE))
                .orElse(null);
        return buildSummary(userId, wallet, daily);
    }

    @Transactional
    public RewardSummaryResponse recordReading(Long userId, int seconds) {
        if (seconds <= 0 || seconds > MAX_HEARTBEAT_SECONDS) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "阅读时长不合法");
        }
        LocalDate today = LocalDate.now(ZONE);
        UserWallet wallet = getOrCreateWallet(userId);
        ReadingDaily daily = readingDailyRepository
                .findByUserIdAndReadingDate(userId, today)
                .orElseGet(() -> newReadingDaily(userId, today));

        long oldCoins = daily.getCoinsEarned();
        long newSeconds = daily.getReadingSeconds() + seconds;
        long calculatedCoins = Math.min(DAILY_COIN_LIMIT,
                (newSeconds / 60) * COINS_PER_MINUTE);
        long reward = Math.max(0, calculatedCoins - oldCoins);

        daily.setReadingSeconds(newSeconds);
        daily.setCoinsEarned(calculatedCoins);
        readingDailyRepository.save(daily);

        if (reward > 0) {
            wallet.setCoinBalance(wallet.getCoinBalance() + reward);
            wallet.setTotalEarned(wallet.getTotalEarned() + reward);
            walletRepository.save(wallet);
            createTransaction(userId, reward, TYPE_READING, "阅读奖励");
        }
        return buildSummary(userId, wallet, daily);
    }

    @Transactional
    public RewardSummaryResponse checkin(Long userId) {
        LocalDate today = LocalDate.now(ZONE);
        Instant start = today.atStartOfDay(ZONE).toInstant();
        Instant end = today.plusDays(1).atStartOfDay(ZONE).toInstant();
        if (transactionRepository.existsByUserIdAndTypeAndCreatedAtBetween(
                userId, TYPE_CHECKIN, start, end)) {
            throw new BusinessException(ErrorCode.CONFLICT, "今天已经签到过了");
        }

        UserWallet wallet = getOrCreateWallet(userId);
        wallet.setCoinBalance(wallet.getCoinBalance() + CHECKIN_REWARD);
        wallet.setTotalEarned(wallet.getTotalEarned() + CHECKIN_REWARD);
        walletRepository.save(wallet);
        createTransaction(userId, CHECKIN_REWARD, TYPE_CHECKIN, "每日签到奖励");
        return summary(userId);
    }

    @Transactional
    public RewardSummaryResponse claimTask(Long userId, String code) {
        TaskDefinition task = TASKS.stream()
                .filter(item -> item.code().equalsIgnoreCase(code))
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.BAD_REQUEST, "阅读任务不存在"));
        LocalDate today = LocalDate.now(ZONE);
        ReadingDaily daily = readingDailyRepository
                .findByUserIdAndReadingDate(userId, today)
                .orElse(null);
        long currentSeconds = daily == null ? 0 : daily.getReadingSeconds();
        if (currentSeconds < task.requiredSeconds()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "阅读时长还未达到任务要求");
        }

        Instant start = today.atStartOfDay(ZONE).toInstant();
        Instant end = today.plusDays(1).atStartOfDay(ZONE).toInstant();
        String transactionType = task.transactionType();
        if (transactionRepository.existsByUserIdAndTypeAndCreatedAtBetween(
                userId, transactionType, start, end)) {
            throw new BusinessException(ErrorCode.CONFLICT, "该任务今天已领取");
        }

        UserWallet wallet = getOrCreateWallet(userId);
        wallet.setCoinBalance(wallet.getCoinBalance() + task.rewardCoins());
        wallet.setTotalEarned(wallet.getTotalEarned() + task.rewardCoins());
        walletRepository.save(wallet);
        createTransaction(userId, task.rewardCoins(), transactionType, task.title());
        return summary(userId);
    }

    private RewardSummaryResponse buildSummary(Long userId, UserWallet wallet, ReadingDaily daily) {
        LocalDate today = LocalDate.now(ZONE);
        Instant start = today.atStartOfDay(ZONE).toInstant();
        Instant end = today.plusDays(1).atStartOfDay(ZONE).toInstant();
        List<CoinTransactionResponse> transactions = transactionRepository
                .findTop10ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(CoinTransactionResponse::from)
                .toList();
        long todaySeconds = daily == null ? 0 : daily.getReadingSeconds();
        List<RewardTaskResponse> tasks = TASKS.stream()
                .map(task -> new RewardTaskResponse(
                        task.code(),
                        task.title(),
                        task.requiredSeconds(),
                        task.rewardCoins(),
                        todaySeconds >= task.requiredSeconds(),
                        transactionRepository.existsByUserIdAndTypeAndCreatedAtBetween(
                                userId, task.transactionType(), start, end)
                ))
                .toList();
        List<CheckinDayResponse> checkinCalendar = buildCheckinCalendar(userId, today, end);
        boolean checkedInToday = transactionRepository.existsByUserIdAndTypeAndCreatedAtBetween(
                userId, TYPE_CHECKIN, start, end);
        double estimatedCashYuan = BigDecimal.valueOf(wallet.getCoinBalance())
                .divide(BigDecimal.valueOf(COINS_PER_YUAN), 2, HALF_UP)
                .doubleValue();
        return new RewardSummaryResponse(
                wallet.getCoinBalance(),
                wallet.getTotalEarned(),
                todaySeconds,
                daily == null ? 0 : daily.getCoinsEarned(),
                DAILY_COIN_LIMIT,
                COINS_PER_MINUTE,
                DAILY_COIN_LIMIT / COINS_PER_MINUTE,
                CHECKIN_REWARD,
                COINS_PER_YUAN,
                estimatedCashYuan,
                checkedInToday,
                transactions,
                tasks,
                checkinCalendar
        );
    }

    private List<CheckinDayResponse> buildCheckinCalendar(
            Long userId, LocalDate today, Instant todayEnd) {
        LocalDate firstDay = today.minusDays(6);
        Instant calendarStart = firstDay.atStartOfDay(ZONE).toInstant();
        Set<LocalDate> checkedDays = transactionRepository
                .findByUserIdAndTypeAndCreatedAtBetweenOrderByCreatedAtAsc(
                        userId, TYPE_CHECKIN, calendarStart, todayEnd)
                .stream()
                .map(transaction -> transaction.getCreatedAt().atZone(ZONE).toLocalDate())
                .collect(java.util.stream.Collectors.toSet());
        String[] labels = {"周一", "周二", "周三", "周四", "周五", "周六", "周日"};
        List<CheckinDayResponse> calendar = new java.util.ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate day = firstDay.plusDays(i);
            calendar.add(new CheckinDayResponse(
                    day.toString(),
                    labels[day.getDayOfWeek().getValue() - 1],
                    CHECKIN_REWARD,
                    checkedDays.contains(day),
                    day.equals(today)
            ));
        }
        return calendar;
    }

    private UserWallet getOrCreateWallet(Long userId) {
        return walletRepository.findById(userId).orElseGet(() -> {
            UserWallet wallet = new UserWallet();
            wallet.setUserId(userId);
            wallet.setCoinBalance(0);
            wallet.setTotalEarned(0);
            return walletRepository.save(wallet);
        });
    }

    private ReadingDaily newReadingDaily(Long userId, LocalDate date) {
        ReadingDaily daily = new ReadingDaily();
        daily.setUserId(userId);
        daily.setReadingDate(date);
        daily.setReadingSeconds(0);
        daily.setCoinsEarned(0);
        return daily;
    }

    private void createTransaction(Long userId, long amount, String type, String description) {
        CoinTransaction transaction = new CoinTransaction();
        transaction.setUserId(userId);
        transaction.setAmount(amount);
        transaction.setType(type);
        transaction.setDescription(description);
        transactionRepository.save(transaction);
    }

    private record TaskDefinition(
            String code,
            String title,
            long requiredSeconds,
            long rewardCoins
    ) {
        String transactionType() {
            return "TASK_" + code;
        }
    }
}
