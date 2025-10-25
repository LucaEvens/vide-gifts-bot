const { PromoCode, PromoUse, User } = require('../models');
const NotificationService = require('./notificationService');
const LoggingService = require('./loggingService');

class PromoService {
    static async activatePromoCode(userId, code) {
        try {
            const promo = await PromoCode.findOne({
                where: { 
                    code: code.toUpperCase(),
                    is_active: true
                }
            });

            if (!promo) {
                return { success: false, error: 'Промокод не найден или неактивен' };
            }

            if (promo.valid_until && new Date() > promo.valid_until) {
                return { success: false, error: 'Промокод просрочен' };
            }

            if (promo.used_count >= promo.max_uses) {
                return { success: false, error: 'Промокод уже использован максимальное количество раз' };
            }

            const existingUse = await PromoUse.findOne({
                where: { promo_id: promo.promo_id, user_id: userId }
            });

            if (existingUse) {
                return { success: false, error: 'Вы уже использовали этот промокод' };
            }

            const user = await User.findByPk(userId);
            if (!user) {
                return { success: false, error: 'Пользователь не найден' };
            }

            let rewardMessage = '';
            switch (promo.type) {
                case 'gems':
                    user.gems_balance += promo.value;
                    rewardMessage = `💎 ${promo.value} гемов`;
                    break;
                default:
                    rewardMessage = `🎁 Награда`;
            }

            await user.save();

            await PromoUse.create({
                promo_id: promo.promo_id,
                user_id: userId
            });

            promo.used_count += 1;
            await promo.save();

            await NotificationService.sendUserNotification(
                userId,
                `🎉 <b>Промокод активирован!</b>\n\n` +
                `Код: <code>${code}</code>\n` +
                `Награда: ${rewardMessage}\n\n` +
                `Новый баланс: 💎 ${user.gems_balance} гемов`
            );

            await LoggingService.logSystemEvent(
                `Промокод активирован: пользователь ${userId} использовал код ${code}`
            );

            return {
                success: true,
                data: {
                    code: promo.code,
                    type: promo.type,
                    value: promo.value,
                    reward: rewardMessage,
                    new_balance: user.gems_balance
                }
            };

        } catch (error) {
            console.error('Activate promo code error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }
}

module.exports = PromoService;