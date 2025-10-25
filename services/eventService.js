const { Event } = require('../models');
const NotificationService = require('./notificationService');

class EventService {
    static async getActiveEvents() {
        try {
            const now = new Date();
            const events = await Event.findAll({
                where: {
                    is_active: true,
                    start_date: { $lte: now },
                    end_date: { $gte: now }
                },
                order: [['end_date', 'ASC']]
            });

            return { success: true, data: events };
        } catch (error) {
            console.error('Get active events error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    static getEventBonusText(event) {
        switch (event.type) {
            case 'discount':
                return `🎁 Скидка: ${((1 - event.multiplier) * 100).toFixed(0)}% на все кейсы!`;
            case 'bonus':
                return `🎁 Бонус: +${event.bonus_gems} гемов к каждой покупке!`;
            case 'special':
                return `🎁 Специальное предложение! Увеличена редкость NFT!`;
            case 'seasonal':
                return `🎁 Сезонное событие! Уникальные награды!`;
            default:
                return `🎁 Специальное предложение!`;
        }
    }
}

module.exports = EventService;