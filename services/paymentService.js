const { User, AdminLog } = require('../models');
const LoggingService = require('../services/loggingService');
const NotificationService = require('../services/notificationService');

class PaymentService {
    
    // Получение доступных пакетов гемов
    static getGemPackages() {
        return [
            { gems: 100, price: 99, bonus: 0 },
            { gems: 500, price: 399, bonus: 50 },
            { gems: 1000, price: 699, bonus: 200 },
            { gems: 2500, price: 1499, bonus: 500 },
            { gems: 5000, price: 2499, bonus: 1500 }
        ];
    }

    // Создание "платежа" - теперь просто информация о пакете
    static async createPayment(userId, gemsAmount) {
        try {
            const packages = this.getGemPackages();
            const selectedPackage = packages.find(p => p.gems === gemsAmount);
            
            if (!selectedPackage) {
                return { success: false, error: 'Неверный пакет гемов' };
            }
            
            // Возвращаем информацию о пакете
            return {
                success: true,
                data: {
                    gems_amount: selectedPackage.gems + selectedPackage.bonus,
                    price: selectedPackage.price,
                    description: `Пакет ${selectedPackage.gems + selectedPackage.bonus} гемов`
                }
            };
            
        } catch (error) {
            console.error('Create payment error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    // Ручное пополнение баланса (для админов)
    static async manualBalanceTopUp(adminId, userId, amount, reason = '') {
        try {
            const user = await User.findByPk(userId);
            if (!user) {
                return { success: false, error: 'Пользователь не найден' };
            }
            
            const oldBalance = user.gems_balance;
            user.gems_balance += amount;
            await user.save();
            
            // Логируем действие админа
            await AdminLog.create({
                admin_id: adminId,
                action: 'MANUAL_BALANCE_TOPUP',
                target_user_id: userId,
                details: `Ручное пополнение: ${oldBalance} → ${user.gems_balance} (${amount > 0 ? '+' : ''}${amount}). Причина: ${reason}`
            });
            
            await LoggingService.logAdminAction(
                adminId,
                'MANUAL_BALANCE_TOPUP',
                userId,
                `Баланс пополнен на ${amount} гемов. Новый баланс: ${user.gems_balance}`
            );
            
            // Уведомляем пользователя
            await NotificationService.sendUserNotification(
                userId,
                `💎 <b>Баланс пополнен!</b>\n\n` +
                `Начислено: <b>${amount}</b> гемов\n` +
                `Новый баланс: <b>${user.gems_balance}</b> гемов\n` +
                `${reason ? `Причина: ${reason}` : ''}`
            );
            
            return {
                success: true,
                data: {
                    user_id: userId,
                    amount_added: amount,
                    old_balance: oldBalance,
                    new_balance: user.gems_balance
                }
            };
            
        } catch (error) {
            console.error('Manual balance top-up error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    // Получение истории "платежей" пользователя
    static async getPaymentHistory(userId, limit = 10) {
        try {
            // В упрощенной версии возвращаем заглушку
            return {
                success: true,
                data: {
                    payments: [],
                    total_spent: 0,
                    total_gems_bought: 0
                }
            };
            
        } catch (error) {
            console.error('Get payment history error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = PaymentService;