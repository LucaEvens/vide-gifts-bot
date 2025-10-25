const rateLimit = require('express-rate-limit');
const { RateLimiterMemory } = require('rate-limiter-flexible');

// Rate limiting для API
const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 минута
    max: 100, // максимум 100 запросов в минуту
    message: {
        success: false,
        error: 'Слишком много запросов. Попробуйте позже.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiting для аутентификации
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 5, // максимум 5 попыток входа
    message: {
        success: false,
        error: 'Слишком много попыток входа. Попробуйте через 15 минут.'
    }
});

// Rate limiting для Telegram бота
class TelegramRateLimiter {
    constructor() {
        this.userLimits = new Map();
        this.cleanupInterval = setInterval(() => this.cleanup(), 60 * 1000); // Очистка каждую минуту
    }

    // Проверка лимита для пользователя
    checkLimit(userId, action, limit = 10, windowMs = 60000) {
        const key = `${userId}_${action}`;
        const now = Date.now();
        
        if (!this.userLimits.has(key)) {
            this.userLimits.set(key, []);
        }
        
        const timestamps = this.userLimits.get(key);
        
        // Удаляем старые временные метки
        const recentTimestamps = timestamps.filter(ts => now - ts < windowMs);
        
        if (recentTimestamps.length >= limit) {
            return false; // Лимит превышен
        }
        
        // Добавляем новую временную метку
        recentTimestamps.push(now);
        this.userLimits.set(key, recentTimestamps);
        
        return true;
    }

    // Очистка старых записей
    cleanup() {
        const now = Date.now();
        for (const [key, timestamps] of this.userLimits.entries()) {
            const recentTimestamps = timestamps.filter(ts => now - ts < 60000); // Храним только последнюю минуту
            if (recentTimestamps.length === 0) {
                this.userLimits.delete(key);
            } else {
                this.userLimits.set(key, recentTimestamps);
            }
        }
    }

    // Получение оставшихся попыток
    getRemainingAttempts(userId, action, limit = 10) {
        const key = `${userId}_${action}`;
        if (!this.userLimits.has(key)) {
            return limit;
        }
        
        const now = Date.now();
        const timestamps = this.userLimits.get(key);
        const recentTimestamps = timestamps.filter(ts => now - ts < 60000);
        
        return Math.max(0, limit - recentTimestamps.length);
    }
}

// Создаем экземпляр rate limiter для бота
const botRateLimiter = new TelegramRateLimiter();

// Middleware для проверки лимитов в боте
const checkBotRateLimit = (action, limit = 10, windowMs = 60000) => {
    return async (ctx, next) => {
        const userId = ctx.from?.id;
        if (!userId) {
            return next();
        }

        if (!botRateLimiter.checkLimit(userId, action, limit, windowMs)) {
            const remaining = botRateLimiter.getRemainingAttempts(userId, action, limit);
            const waitTime = Math.ceil(windowMs / 60000); // В минутах
            
            if (ctx.updateType === 'message') {
                await ctx.reply(
                    `❌ Слишком много запросов. Попробуйте через ${waitTime} минут(ы).\n` +
                    `Осталось попыток: ${remaining}`
                );
            } else if (ctx.updateType === 'callback_query') {
                await ctx.answerCbQuery(`Подождите ${waitTime} минут(ы)`);
            }
            
            return;
        }

        await next();
    };
};

module.exports = {
    apiLimiter,
    authLimiter,
    botRateLimiter,
    checkBotRateLimit
};