const LoggingService = require('../services/loggingService');

class ErrorHandler {
    // Обработчик ошибок для Express
    static handleExpressError(err, req, res, next) {
        console.error('Express Error:', err);

        // Логируем ошибку
        LoggingService.logSystemEvent(
            `Ошибка Express: ${err.message}\nURL: ${req.url}\nMethod: ${req.method}`
        ).catch(console.error);

        // Отправляем ответ клиенту
        if (err.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                error: 'Ошибка валидации',
                details: err.errors
            });
        }

        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                success: false,
                error: 'Конфликт данных',
                details: 'Запись уже существует'
            });
        }

        if (err.name === 'SequelizeDatabaseError') {
            return res.status(500).json({
                success: false,
                error: 'Ошибка базы данных'
            });
        }

        res.status(500).json({
            success: false,
            error: 'Внутренняя ошибка сервера'
        });
    }

    // Обработчик ошибок для Telegram бота
    static handleBotError(err, ctx) {
        console.error('Bot Error:', err);

        // Логируем ошибку
        LoggingService.logSystemEvent(
            `Ошибка бота: ${err.message}\nUser: ${ctx.from?.id}\nUpdate: ${ctx.updateType}`
        ).catch(console.error);

        // Отправляем сообщение пользователю
        if (ctx.updateType === 'message') {
            ctx.reply('❌ Произошла ошибка. Пожалуйста, попробуйте позже.').catch(console.error);
        } else if (ctx.updateType === 'callback_query') {
            ctx.answerCbQuery('❌ Ошибка').catch(console.error);
        }
    }

    // Глобальный обработчик необработанных исключений
    static setupGlobalHandlers() {
        process.on('unhandledRejection', (reason, promise) => {
            console.error('Unhandled Rejection at:', promise, 'reason:', reason);
            LoggingService.logSystemEvent(
                `Необработанное отклонение: ${reason}`
            ).catch(console.error);
        });

        process.on('uncaughtException', (error) => {
            console.error('Uncaught Exception:', error);
            LoggingService.logSystemEvent(
                `Необработанное исключение: ${error.message}`
            ).catch(console.error);
            
            // В продакшене лучше завершить процесс
            if (process.env.NODE_ENV === 'production') {
                process.exit(1);
            }
        });
    }

    // Обертка для асинхронных функций Express
    static asyncHandler(fn) {
        return (req, res, next) => {
            Promise.resolve(fn(req, res, next)).catch(next);
        };
    }

    // Обертка для обработчиков Telegram бота
    static wrapBotHandler(handler) {
        return async (ctx, next) => {
            try {
                await handler(ctx, next);
            } catch (error) {
                this.handleBotError(error, ctx);
            }
        };
    }
}

module.exports = ErrorHandler;