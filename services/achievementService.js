const { Achievement, UserAchievement, User } = require('../models');
const NotificationService = require('./notificationService');

class AchievementService {
    static async updateProgress(userId, conditionType, progress = 1) {
        try {
            const achievements = await Achievement.findAll({
                where: { condition_type: conditionType }
            });

            for (const achievement of achievements) {
                let userAchievement = await UserAchievement.findOne({
                    where: {
                        user_id: userId,
                        achievement_id: achievement.achievement_id
                    }
                });

                if (!userAchievement) {
                    userAchievement = await UserAchievement.create({
                        user_id: userId,
                        achievement_id: achievement.achievement_id,
                        progress: 0
                    });
                }

                if (!userAchievement.completed) {
                    const newProgress = Math.min(userAchievement.progress + progress, achievement.condition_value);
                    userAchievement.progress = newProgress;

                    if (newProgress >= achievement.condition_value) {
                        userAchievement.completed = true;
                        userAchievement.completed_at = new Date();
                        
                        await NotificationService.sendUserNotification(
                            userId,
                            `🏆 <b>Новое достижение!</b>\n\n` +
                            `${achievement.icon} <b>${achievement.name}</b>\n` +
                            `${achievement.description}\n\n` +
                            `🎁 Награда: 💎 ${achievement.reward_gems} гемов`
                        );
                    }

                    await userAchievement.save();
                }
            }

            return { success: true };

        } catch (error) {
            console.error('Update achievement progress error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    static async claimAchievementReward(userId, achievementId) {
        try {
            const userAchievement = await UserAchievement.findOne({
                where: {
                    user_id: userId,
                    achievement_id: achievementId
                },
                include: [Achievement]
            });

            if (!userAchievement || !userAchievement.completed || userAchievement.reward_claimed) {
                return { success: false, error: 'Achievement not available for claim' };
            }

            const user = await User.findByPk(userId);
            user.gems_balance += userAchievement.Achievement.reward_gems;
            await user.save();

            userAchievement.reward_claimed = true;
            await userAchievement.save();

            return {
                success: true,
                data: {
                    achievement: userAchievement.Achievement.name,
                    reward: userAchievement.Achievement.reward_gems,
                    new_balance: user.gems_balance
                }
            };

        } catch (error) {
            console.error('Claim achievement reward error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    static async getUserAchievements(userId) {
        try {
            const userAchievements = await UserAchievement.findAll({
                where: { user_id: userId },
                include: [Achievement]
            });

            const achievements = await Achievement.findAll();

            const result = achievements.map(achievement => {
                const userAchievement = userAchievements.find(ua => 
                    ua.achievement_id === achievement.achievement_id
                );
                
                return {
                    id: achievement.achievement_id,
                    name: achievement.name,
                    description: achievement.description,
                    icon: achievement.icon,
                    reward: achievement.reward_gems,
                    progress: userAchievement?.progress || 0,
                    target: achievement.condition_value,
                    completed: userAchievement?.completed || false,
                    reward_claimed: userAchievement?.reward_claimed || false
                };
            });

            return {
                success: true,
                data: result
            };

        } catch (error) {
            console.error('Get user achievements error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = AchievementService;