require('dotenv').config();
const express = require('express');
const { Telegraf, session } = require('telegraf');
const { sequelize } = require('./models');

// Инициализация
const SystemInitializer = require('./init');
const ErrorHandler = require('./middleware/errorHandler');
const PerformanceService = require('./services/performanceService');

// Роуты
const apiRoutes = require('./routes/api');
const webhookRoutes = require('./routes/webhook');
const healthRoutes = require('./routes/health');

// Бот хендлеры
const BotHandlers = require('./bot/handlers');

class Application {
    constructor() {
        this.app = express();
        this.bot = new Telegraf(process.env.BOT_TOKEN);
        this.port = process.env.PORT || 3000;
        this.isProduction = process.env.NODE_ENV === 'production';
    }

    async initialize() {
        try {
            console.log('🚀 Инициализация приложения Vide Gifts...');

            // Инициализация системы
            await SystemInitializer.initialize();

            // Настройка обработчиков ошибок
            ErrorHandler.setupGlobalHandlers();

            // Настройка middleware
            this.setupMiddleware();

            // Настройка роутов
            this.setupRoutes();

            // Настройка бота
            await this.setupBot();

            // Запуск сервера
            await this.startServer();

            // Настройка graceful shutdown
            this.setupGracefulShutdown();

        } catch (error) {
            console.error('❌ Ошибка инициализации приложения:', error);
            process.exit(1);
        }
    }

    setupMiddleware() {
        // Базовое middleware
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        // Мониторинг производительности
        this.app.use(PerformanceService.performanceMiddleware);

        // Статические файлы
        this.app.use('/webapp', express.static('webapp'));
        this.app.use('/assets', express.static('webapp/assets'));

        // CORS
        this.app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
            res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            next();
        });
    }

    setupRoutes() {
        // API роуты
        this.app.use('/api', apiRoutes);
        this.app.use('/webhook', webhookRoutes);
        this.app.use('/health', healthRoutes);

        // Главная страница
        this.app.get('/', (req, res) => {
            res.json({
                status: 'ok',
                service: 'Vide Gifts Bot',
                version: '1.0.0',
                timestamp: new Date().toISOString()
            });
        });

        // 404 обработчик
        this.app.use('*', (req, res) => {
            res.status(404).json({
                success: false,
                error: 'Маршрут не найден'
            });
        });

        // Обработчик ошибок
        this.app.use(ErrorHandler.handleExpressError);
    }

    async setupBotCommands() {
        try {
            await this.bot.telegram.setMyCommands([
                {
                    command: 'start',
                    description: 'Запустить бота'
                },
                {
                    command: 'menu',
                    description: 'Главное меню'
                },
                {
                    command: 'help',
                    description: 'Помощь и список команд'
                },
                {
                    command: 'balance',
                    description: 'Мой баланс гемов'
                },
                {
                    command: 'inventory',
                    description: 'Мой инвентарь NFT'
                },
                {
                    command: 'cases',
                    description: 'Открыть кейсы'
                },
                {
                    command: 'referrals',
                    description: 'Реферальная система'
                },
                {
                    command: 'daily',
                    description: 'Ежедневная награда'
                },
                {
                    command: 'achievements',
                    description: 'Мои достижения'
                },
                {
                    command: 'support',
                    description: 'Техническая поддержка'
                },
                {
                    command: 'promo',
                    description: 'Активировать промокод'
                },
                {
                    command: 'admin',
                    description: 'Админ панель'
                }
            ]);

            console.log('✅ Команды бота настроены');
        } catch (error) {
            console.error('❌ Ошибка настройки команд бота:', error);
        }
    }

    async setupBot() {
        try {
            // Session middleware
            this.bot.use(session());

            // Настройка команд бота
            await this.setupBotCommands();

            // Инициализация обработчиков бота
            new BotHandlers(this.bot);

            if (this.isProduction) {
                // Webhook режим для продакшена
                const webhookPath = `/webhook/${this.bot.secretPathComponent()}`;
                this.app.use(this.bot.webhookCallback(webhookPath));
                
                const webhookUrl = `${process.env.WEBHOOK_URL}${webhookPath}`;
                await this.bot.telegram.setWebhook(webhookUrl);
                
                console.log(`🤖 Бот запущен в webhook режиме: ${webhookUrl}`);
            } else {
                // Polling режим для разработки
                await this.bot.launch();
                console.log('🤖 Бот запущен в polling режиме');
            }

            console.log('✅ Бот успешно инициализирован');
        } catch (error) {
            console.error('❌ Ошибка настройки бота:', error);
            throw error;
        }
    }

    async startServer() {
        return new Promise((resolve, reject) => {
            this.server = this.app.listen(this.port, (err) => {
                if (err) {
                    reject(err);
                    return;
                }

                console.log(`✅ Сервер запущен на порту ${this.port}`);
                console.log(`🌐 Web App доступен по адресу: http://localhost:${this.port}/webapp`);
                console.log(`📊 Метрики доступны по адресу: http://localhost:${this.port}/health`);
                
                if (this.isProduction) {
                    console.log(`🔗 Webhook URL: ${process.env.WEBHOOK_URL}/webhook`);
                }

                resolve();
            });
        });
    }

    setupGracefulShutdown() {
        const shutdown = async (signal) => {
            console.log(`\n📦 Получен сигнал ${signal}. Завершение работы...`);
            
            try {
                // Останавливаем сервер
                if (this.server) {
                    this.server.close(() => {
                        console.log('✅ HTTP сервер остановлен');
                    });
                }

                // Останавливаем бота
                if (this.bot) {
                    await this.bot.stop(signal);
                    console.log('🤖 Бот остановлен');
                }

                // Закрываем соединение с БД
                if (sequelize) {
                    await sequelize.close();
                    console.log('🗄️ Соединение с БД закрыто');
                }

                console.log('✅ Приложение завершило работу');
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
}

// Создание и запуск приложения
const app = new Application();

// Запуск если файл запущен напрямую
if (require.main === module) {
    app.initialize().catch((error) => {
        console.error('❌ Не удалось запустить приложение:', error);
        process.exit(1);
    });
}

module.exports = app;