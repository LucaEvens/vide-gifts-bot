module.exports = {
    // Настройки бота
    bot: {
        username: process.env.BOT_USERNAME || 'VideGiftsBot',
        support_username: process.env.SUPPORT_USERNAME || 'VideGiftsSupport',
        channels: {
            news: process.env.NEWS_CHANNEL || '@VideGiftsNews',
            announcements: process.env.ANNOUNCEMENTS_CHANNEL || '@VideGiftsAnnouncements'
        }
    },

    // Настройки экономики
    economy: {
        min_gem_amount: 1,
        max_gem_amount: 1000000,
        gem_packages: [
            { gems: 100, price: 99, bonus: 0 },
            { gems: 500, price: 399, bonus: 50 },
            { gems: 1000, price: 699, bonus: 200 },
            { gems: 2500, price: 1499, bonus: 500 },
            { gems: 5000, price: 2499, bonus: 1500 }
        ],
        referral_bonus: 100,
        welcome_bonus: 50
    },

    // Настройки кейсов
    cases: {
        max_drop_chance: 100,
        min_drop_chance: 0.1,
        max_nfts_per_case: 20,
        default_visibility: false
    },

    // Настройки админ-системы
    admin: {
        levels: {
            1: { name: 'Intern', color: '#95a5a6' },
            2: { name: 'Helper', color: '#3498db' },
            3: { name: 'PR Assistant', color: '#9b59b6' },
            4: { name: 'Senior PR Assistant', color: '#e67e22' },
            5: { name: 'Deputy PR Manager', color: '#e74c3c' },
            6: { name: 'PR Manager', color: '#f39c12' },
            7: { name: 'Project Manager', color: '#d35400' },
            8: { name: 'Developer', color: '#c0392b' }
        },
        permissions: {
            // Детальные разрешения для каждого уровня
            1: ['support_reply', 'view_stats'],
            2: ['user_info', 'basic_moderation'],
            3: ['givemedia_request', 'promo_create'],
            4: ['case_management', 'event_management'],
            5: ['givemedia_approve', 'user_balance'],
            6: ['admin_levels', 'content_management'],
            7: ['user_management', 'system_settings'],
            8: ['all_permissions']
        }
    },

    // Настройки безопасности
    security: {
        max_login_attempts: 5,
        session_timeout: 30 * 60 * 1000, // 30 минут
        password_min_length: 8,
        rate_limiting: {
            messages: 10, // сообщений в минуту
            calls: 5,     // callback запросов в минуту
            api: 100      // API запросов в минуту
        }
    },

    // Настройки уведомлений
    notifications: {
        enabled: true,
        types: {
            payments: true,
            achievements: true,
            referrals: true,
            admin_actions: true,
            system_alerts: true
        },
        channels: {
            telegram: true,
            email: false,
            push: false
        }
    }
};