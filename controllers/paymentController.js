const { User, AdminLog } = require('../models');
const PaymentService = require('../services/paymentService');
const LoggingService = require('../services/loggingService');
const NotificationService = require('../services/notificationService');

class PaymentController {
    
    // Получение информации о пакете гемов
    static async getPackageInfo(userId, gemsAmount) {
        try {
            const packages = PaymentService.getGemPackages();
            const selectedPackage = packages.find(p => p.gems === gemsAmount);
            
            if (!selectedPackage) {
                return { success: false, error: 'Неверный пакет гемов' };
            }
            
            const result = await PaymentService.createPayment(userId, gemsAmount);
            
            if (result.success) {
                await LoggingService.logSystemEvent(
                    `Запрос информации о пакете: пользователь ${userId} интересуется пакетом ${gemsAmount} гемов`
                );
            }
            
            return result;
            
        } catch (error) {
            console.error('Get package info error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Получение доступных пакетов гемов
    static async getGemPackages() {
        try {
            const packages = PaymentService.getGemPackages();
            
            return {
                success: true,
                data: packages
            };
            
        } catch (error) {
            console.error('Get gem packages error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Ручное пополнение баланса (для админов)
    static async manualBalanceTopUp(adminId, userId, amount, reason = '') {
        try {
            const result = await PaymentService.manualBalanceTopUp(adminId, userId, amount, reason);
            return result;
            
        } catch (error) {
            console.error('Manual balance top-up error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Получение истории пополнений
    static async getPaymentHistory(userId, limit = 10) {
        try {
            const result = await PaymentService.getPaymentHistory(userId, limit);
            return result;
            
        } catch (error) {
            console.error('Get payment history error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = PaymentController;