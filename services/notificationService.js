const { Telegraf } = require('telegraf');
const { User } = require('../models');
const bot = new Telegraf(process.env.BOT_TOKEN);

class NotificationService {
    
    // Отправка уведомления пользователю
    static async sendUserNotification(userId, message, options = {}) {
        try {
            await bot.telegram.sendMessage(userId, message, {
                parse_mode: 'HTML',
                ...options
            });
            return true;
        } catch (error) {
            console.error(`Notification error for user ${userId}:`, error.message);
            return false;
        }
    }
    
    // Массовая рассылка
    static async broadcastMessage(message, userFilter = {}) {
        try {
            const users = await User.findAll({
                where: userFilter,
                attributes: ['user_id']
            });
            
            let successCount = 0;
            let failCount = 0;
            
            for (const user of users) {
                const success = await this.sendUserNotification(user.user_id, message);
                if (success) {
                    successCount++;
                    // Задержка чтобы не превысить лимиты Telegram
                    await new Promise(resolve => setTimeout(resolve, 100));
                } else {
                    failCount++;
                }
            }
            
            return {
                success: true,
                data: {
                    total: users.length,
                    success: successCount,
                    failed: failCount
                }
            };
            
        } catch (error) {
            console.error('Broadcast error:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = NotificationService;