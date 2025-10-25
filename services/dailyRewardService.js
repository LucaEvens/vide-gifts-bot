const { DailyReward, User } = require('../models');
const NotificationService = require('./notificationService');

class DailyRewardService {
    static REWARDS = [10, 20, 30, 40, 50, 75, 100];

    static async canClaimReward(userId) {
        try {
            let reward = await DailyReward.findOne({ where: { user_id: userId } });
            
            if (!reward) {
                return { 
                    canClaim: true, 
                    streak: 1,
                    nextReward: this.REWARDS[0]
                };
            }

            const now = new Date();
            const lastClaim = new Date(reward.last_claim);
            const hoursDiff = (now - lastClaim) / (1000 * 60 * 60);

            if (hoursDiff > 24) {
                reward.streak = 1;
                await reward.save();
            }

            const canClaim = hoursDiff >= 24;
            const nextReward = this.REWARDS[Math.min(reward.streak - 1, this.REWARDS.length - 1)];

            return {
                canClaim,
                streak: reward.streak,
                nextReward,
                hoursUntilNext: canClaim ? 0 : Math.ceil(24 - hoursDiff)
            };

        } catch (error) {
            console.error('Can claim reward error:', error);
            return { canClaim: false, error: 'Internal error' };
        }
    }

    static async claimReward(userId) {
        try {
            const claimCheck = await this.canClaimReward(userId);
            if (!claimCheck.canClaim) {
                return { 
                    success: false, 
                    error: `Следующая награда через ${claimCheck.hoursUntilNext} часов` 
                };
            }

            let reward = await DailyReward.findOne({ where: { user_id: userId } });
            const user = await User.findByPk(userId);

            if (!user) {
                return { success: false, error: 'User not found' };
            }

            const rewardIndex = Math.min((reward?.streak || 1) - 1, this.REWARDS.length - 1);
            const rewardAmount = this.REWARDS[rewardIndex];

            if (!reward) {
                reward = await DailyReward.create({
                    user_id: userId,
                    streak: 1,
                    last_claim: new Date(),
                    total_claimed: rewardAmount
                });
            } else {
                reward.streak = reward.streak >= 7 ? 1 : reward.streak + 1;
                reward.last_claim = new Date();
                reward.total_claimed += rewardAmount;
                await reward.save();
            }

            user.gems_balance += rewardAmount;
            await user.save();

            await NotificationService.sendUserNotification(
                userId,
                `🎁 <b>Ежедневная награда!</b>\n\n` +
                `Стрик: ${reward.streak} день(дней)\n` +
                `Получено: 💎 ${rewardAmount} гемов\n` +
                `Общий баланс: 💎 ${user.gems_balance} гемов`
            );

            return {
                success: true,
                data: {
                    amount: rewardAmount,
                    streak: reward.streak,
                    new_balance: user.gems_balance,
                    next_reward: this.REWARDS[Math.min(reward.streak, this.REWARDS.length - 1)]
                }
            };

        } catch (error) {
            console.error('Claim reward error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    static async getRewardStats(userId) {
        try {
            const reward = await DailyReward.findOne({ where: { user_id: userId } });
            const claimCheck = await this.canClaimReward(userId);

            return {
                success: true,
                data: {
                    current_streak: reward?.streak || 0,
                    total_claimed: reward?.total_claimed || 0,
                    can_claim: claimCheck.canClaim,
                    next_reward: claimCheck.nextReward,
                    hours_until_next: claimCheck.hoursUntilNext || 0
                }
            };

        } catch (error) {
            console.error('Reward stats error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = DailyRewardService;