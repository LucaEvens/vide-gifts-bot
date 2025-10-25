const { Event } = require('../models');
const NotificationService = require('./notificationService');
const LoggingService = require('./loggingService');

class EventService {
    // Получение активных событий
    static async getActiveEvents() {
        try {
            const now = new Date();
            const events = await Event.findAll({
                where: {
                    is_active: true,
                    start_date: { [Op.lte]: now },
                    end_date: { [Op.gte]: now }
                },
                order: [['end_date', 'ASC']]
            });

            return { success: true, data: events };
        } catch (error) {
            console.error('Get active events error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    // Создание события
    static async createEvent(eventData, adminId) {
        try {
            const event = await Event.create({
                ...eventData,
                created_by: adminId
            });

            await LoggingService.logAdminAction(
                adminId,
                'CREATE_EVENT',
                null,
                `Создано событие: ${eventData.name}`
            );

            // Рассылка уведомления о новом событии
            if (eventData.is_active) {
                await this.notifyAboutNewEvent(event);
            }

            return { success: true, data: { event } };
        } catch (error) {
            console.error('Create event error:', error);
            return { success: false, error: 'Internal error' };
        }
    }

    // Уведомление о новом событии
    static async notifyAboutNewEvent(event) {
        const message = `🎉 <b>Новое событие!</b>\n\n` +
                       `<b>${event.name}</b>\n` +
                       `${event.description}\n\n` +
                       `📅 До: ${event.end_date.toLocaleDateString()}\n` +
                       this.getEventBonusText(event);

        await NotificationService.broadcastMessage(message, {
            is_blocked: false
        });
    }

    // Получение текста бонуса события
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

    // Применение модификаторов событий
    static applyEventModifiers(baseValue, eventType) {
        const events = this.getActiveEventsSync();
        let finalValue = baseValue;

        events.forEach(event => {
            if (event.type === eventType) {
                switch (event.type) {
                    case 'discount':
                        finalValue *= event.multiplier;
                        break;
                    case 'bonus':
                        finalValue += event.bonus_gems;
                        break;
                }
            }
        });

        return Math.round(finalValue);
    }

    // Синхронная версия получения событий (для использования в других сервисах)
    static getActiveEventsSync() {
        // В реальной реализации здесь может быть кэш
        return [];
    }

    // Получение статистики событий
    static async getEventStats(eventId) {
        try {
            const event = await Event.findByPk(eventId);
            if (!event) {
                return { success: false, error: 'Event not found' };
            }

            // Здесь можно добавить сбор статистики по событию
            const stats = {
                event_id: event.event_id,
                name: event.name,
                duration: Math.round((event.end_date - event.start_date) / (1000 * 60 * 60 * 24)),
                days_remaining: Math.max(0, Math.round((event.end_date - new Date()) / (1000 * 60 * 60 * 24))),
                total_participants: 0, // Можно добавить подсчет участников
                total_bonus_distributed: 0 // Можно добавить подсчет бонусов
            };

            return { success: true, data: stats };
        } catch (error) {
            console.error('Get event stats error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = EventService;