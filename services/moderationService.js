const { Telegraf } = require('telegraf');
const bot = new Telegraf(process.env.BOT_TOKEN);

class ModerationService {
    // Проверка текста на запрещенный контент
    static containsProhibitedContent(text) {
        if (!text) return false;
        
        const prohibitedPatterns = [
            /http[s]?:\/\/[^\s]+/gi, // URLs
            /@\w+/gi, // Mentions
            /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi, // Emails
            /(\+7|8)[\s-]?\(?[0-9]{3}\)?[\s-]?[0-9]{3}[\s-]?[0-9]{2}[\s-]?[0-9]{2}/gi, // Phone numbers
        ];

        return prohibitedPatterns.some(pattern => pattern.test(text));
    }

    // Проверка изображения (заглушка - в реальности нужно использовать API)
    static async validateImage(imageUrl) {
        try {
            // Здесь можно интегрировать с сервисами модерации изображений
            // Например: Google Cloud Vision API, Amazon Rekognition и т.д.
            return { safe: true, reason: '' };
        } catch (error) {
            console.error('Image validation error:', error);
            return { safe: true, reason: 'Validation error' };
        }
    }

    // Автоматическая модерация сообщения поддержки
    static async moderateSupportMessage(userId, message) {
        try {
            const issues = [];

            // Проверка на спам
            if (message.length > 1000) {
                issues.push('Сообщение слишком длинное');
            }

            // Проверка на запрещенный контент
            if (this.containsProhibitedContent(message)) {
                issues.push('Обнаружен запрещенный контент (ссылки, контакты и т.д.)');
            }

            // Проверка частоты сообщений (можно добавить Redis для подсчета)
            if (issues.length > 0) {
                await LoggingService.logSystemEvent(
                    `Модерация: пользователь ${userId} отправил подозрительное сообщение. Проблемы: ${issues.join(', ')}`
                );

                // Уведомление админам
                await NotificationService.notifyAdmins(
                    3, // Минимальный уровень админа
                    `🚨 Подозрительное сообщение от пользователя ${userId}:\n\n${message.substring(0, 200)}...`
                );
            }

            return {
                allowed: issues.length === 0,
                issues,
                requires_review: issues.length > 0
            };

        } catch (error) {
            console.error('Moderation error:', error);
            return { allowed: true, issues: [], requires_review: false };
        }
    }

    // Модерация имени пользователя
    static moderateUsername(username) {
        if (!username) return { allowed: true, reason: '' };

        const prohibited = [
            'admin', 'support', 'moderator', 'owner',
            'официальный', 'поддержка', 'админ', 'модератор'
        ];

        const hasProhibited = prohibited.some(word => 
            username.toLowerCase().includes(word)
        );

        return {
            allowed: !hasProhibited,
            reason: hasProhibited ? 'Имя пользователя содержит запрещенные слова' : ''
        };
    }
}

module.exports = ModerationService;