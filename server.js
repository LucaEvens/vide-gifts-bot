require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Telegraf } = require('telegraf');
const { sequelize } = require('./models');

// Инициализация
const SystemInitializer = require('./init');
const ErrorHandler = require('./middleware/errorHandler');
const PerformanceService = require('./services/performanceService');
const { apiLimiter } = require('./middleware/rateLimit');

// Роуты
const apiRoutes = require('./routes/api');
const webhookRoutes = require('./routes/webhook');
const healthRoutes = require('./routes/health');

// Создание приложения
const app = express();
const bot = new Telegraf(process.env.BOT_TOKEN);

// Базовая конфигурация
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
    try {
        console.log('🚀 Запуск сервера Vide Gifts...');

        // Инициализация системы
        await SystemInitializer.initialize();

        // Настройка глобальных обработчиков ошибок
        ErrorHandler.setupGlobalHandlers();

        // Middleware
        app.use(cors());
        app.use(bodyParser.json());
        app.use(bodyParser.urlencoded({ extended: true }));
        
        // Мониторинг производительности
        app.use(PerformanceService.performanceMiddleware);
        
        // Rate limiting
        app.use('/api/', apiLimiter);

        // Статические файлы для Web App
        app.use('/webapp', express.static('webapp'));

        // Роуты
        app.use('/api', apiRoutes);
        app.use('/webhook', webhookRoutes);
        app.use('/health', healthRoutes);

        // Роут для проверки статуса
        app.get('/', (req, res) => {
            res.json({
                status: 'ok',
                service: 'Vide Gifts Bot',
                version: '1.0.0',
                timestamp: new Date().toISOString()
            });
        });

        // Обработка 404
        app.use('*', (req, res) => {
            res.status(404).json({
                success: false,
                error: 'Маршрут не найден'
            });
        });

        // Обработчик ошибок Express
        app.use(ErrorHandler.handleExpressError);

        // Запуск бота
        if (isProduction) {
            // Webhook режим для продакшена
            app.use(bot.webhookCallback('/webhook'));
            await bot.telegram.setWebhook(`${process.env.WEBHOOK_URL}/webhook`);
            console.log('🤖 Бот запущен в webhook режиме');
        } else {
            // Polling режим для разработки
            await bot.launch();
            console.log('🤖 Бот запущен в polling режиме');
        }

        // Запуск сервера
        app.listen(PORT, () => {
            console.log(`✅ Сервер запущен на порту ${PORT}`);
            console.log(`🌐 Web App доступен по адресу: http://localhost:${PORT}/webapp`);
            console.log(`📊 Метрики доступны по адресу: http://localhost:${PORT}/health`);
            
            if (isProduction) {
                console.log(`🔗 Webhook URL: ${process.env.WEBHOOK_URL}/webhook`);
            }
        });

        // Graceful shutdown
        setupGracefulShutdown();

    } catch (error) {
        console.error('❌ Ошибка запуска сервера:', error);
        process.exit(1);
    }
}

function setupGracefulShutdown() {
    const shutdown = async (signal) => {
        console.log(`\n📦 Получен сигнал ${signal}. Завершение работы...`);
        
        try {
            // Останавливаем бота
            if (bot) {
                bot.stop(signal);
                console.log('🤖 Бот остановлен');
            }
            
            // Закрываем соединение с БД
            if (sequelize) {
                await sequelize.close();
                console.log('🗄️ Соединение с БД закрыто');
            }
            
            console.log('✅ Сервер завершил работу');
            process.exit(0);
        } catch (error) {
            console.error('❌ Ошибка при завершении работы:', error);
            process.exit(1);
        }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGUSR2', () => shutdown('SIGUSR2')); // Для nodemon
}

// Запуск сервера
if (require.main === module) {
    startServer();
}

module.exports = { app, bot };