const { Referral, User } = require('../models');
const NotificationService = require('./notificationService');
const LoggingService = require('./loggingService');

class ReferralService {
    static REFERRAL_BONUS = 100;
    static WELCOME_BONUS = 50;

    static generateReferralLink(userId) {
        const botUsername = process.env.BOT_USERNAME || 'VideGiftsBot';
        return `https://t.me/${botUsername}?start=ref_${userId}`;
    }

    static async handleReferral(userId, referrerId) {
        try {
            const existingReferral = await Referral.findOne({
                where: { referred_id: userId }
            });

            if (existingReferral) {
                return { success: false, error: 'User already referred' };
            }

            const referrer = await User.findByPk(referrerId);
            if (!referrer) {
                return { success: false, error: 'Referrer not found' };
            }

            await Referral.create({
                referrer_id: referrerId,
                referred_id: userId
            });

            referrer.gems_balance += this.REFERRAL_BONUS;
            await referrer.save();

            const newUser = await User.findByPk(userId);
            if (newUser) {
                newUser.gems_balance += this.WELCOME_BONUS;
                await newUser.save();
            }

            await NotificationService.sendUserNotification(
                referrerId,
                `🎉 <b>Реферальный бонус!</b>\n\nВы получили 💎 ${this.REFERRAL_BONUS} гемов за приглашение нового пользователя!`
            );

            await NotificationService.sendUserNotification(
                userId,
                `🎁 <b>Добро пожаловать!</b>\n\nВы получили 💎 ${this.WELCOME_BONUS} гемов как новый пользователь!`
            );

            await LoggingService.logSystemEvent(
                `Реферал: пользователь ${referrerId} пригласил ${userId}. Бонусы начислены.`
            );

            return { 
                success: true, 
                data: { 
                    referrer_bonus: this.REFERRAL_BONUS,
                    welcome_bonus: this.WELCOME_BONUS 
                } 
            };

        } catch (error) {
            console.error('Referral handling error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    static async getReferralStats(userId) {
        try {
            const totalReferrals = await Referral.count({
                where: { referrer_id: userId }
            });

            const totalBonus = totalReferrals * this.REFERRAL_BONUS;

            return {
                success: true,
                data: {
                    total_referrals: totalReferrals,
                    total_bonus: totalBonus,
                    referral_link: this.generateReferralLink(userId)
                }
            };

        } catch (error) {
            console.error('Referral stats error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = ReferralService;