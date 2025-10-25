const { User, Case, NFTItem, UserInventory, SupportTicket, GiveMediaRequest, AdminLog, Referral, sequelize } = require('../models');
const LoggingService = require('../services/loggingService');
const { adminLevels } = require('../middleware/adminAuth');

class AdminController {
    
    // Управление пользователями
    static async manageUsers(ctx, page = 1, search = '') {
        try {
            const limit = 10;
            const offset = (page - 1) * limit;
            
            let whereCondition = {};
            if (search) {
                whereCondition = {
                    [sequelize.Op.or]: [
                        { user_id: { [sequelize.Op.like]: `%${search}%` } },
                        { username: { [sequelize.Op.like]: `%${search}%` } }
                    ]
                };
            }
            
            const { count, rows: users } = await User.findAndCountAll({
                where: whereCondition,
                limit,
                offset,
                order: [['created_at', 'DESC']]
            });
            
            const totalPages = Math.ceil(count / limit);
            
            let message = `👥 <b>Управление пользователями</b>\n\n`;
            message += `Всего пользователей: ${count}\n`;
            message += `Страница: ${page}/${totalPages}\n\n`;
            
            users.forEach(user => {
                const status = user.is_blocked ? '🚫' : '✅';
                message += `${status} ID: ${user.user_id} | @${user.username || 'N/A'}\n`;
                message += `💎 ${user.gems_balance} | 👑 ${user.admin_level}\n\n`;
            });
            
            const keyboard = {
                inline_keyboard: []
            };
            
            // Кнопки навигации
            const navButtons = [];
            if (page > 1) navButtons.push({ text: '⬅️ Назад', callback_data: `admin_users_${page-1}_${search}` });
            if (page < totalPages) navButtons.push({ text: 'Вперед ➡️', callback_data: `admin_users_${page+1}_${search}` });
            if (navButtons.length > 0) keyboard.inline_keyboard.push(navButtons);
            
            // Кнопки действий
            keyboard.inline_keyboard.push([
                { text: '🎯 Выбрать пользователя', callback_data: 'admin_select_user' },
                { text: '🔍 Поиск', callback_data: 'admin_search_users' }
            ]);
            
            keyboard.inline_keyboard.push([
                { text: '📊 Статистика', callback_data: 'admin_stats' },
                { text: '🔙 Назад', callback_data: 'admin_main' }
            ]);
            
            await ctx.editMessageText(message, { 
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
            
        } catch (error) {
            console.error('Manage users error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки пользователей');
        }
    }
    
    // Статистика системы
    static async showStats(ctx) {
        try {
            const totalUsers = await User.count();
            const totalCases = await UserInventory.count();
            const totalGems = await User.sum('gems_balance');
            const openTickets = await SupportTicket.count({ where: { status: 'open' } });
            const pendingRequests = await GiveMediaRequest.count({ where: { status: 'pending' } });
            
            // Топ пользователей по гемам
            const topUsers = await User.findAll({
                order: [['gems_balance', 'DESC']],
                limit: 5
            });
            
            let message = `📊 <b>Статистика системы</b>\n\n`;
            message += `👥 Всего пользователей: ${totalUsers}\n`;
            message += `🎁 Открыто кейсов: ${totalCases}\n`;
            message += `💎 Всего гемов в системе: ${totalGems || 0}\n`;
            message += `🆘 Открытых тикетов: ${openTickets}\n`;
            message += `📋 Ожидающих заявок: ${pendingRequests}\n\n`;
            
            message += `🏆 <b>Топ пользователей:</b>\n`;
            topUsers.forEach((user, index) => {
                const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
                message += `${medals[index]} @${user.username || user.user_id} - 💎 ${user.gems_balance}\n`;
            });
            
            const keyboard = {
                inline_keyboard: [
                    [{ text: '🔄 Обновить', callback_data: 'admin_stats' }],
                    [{ text: '🔙 Назад', callback_data: 'admin_main' }]
                ]
            };
            
            if (ctx.updateType === 'callback_query') {
                await ctx.editMessageText(message, { 
                    parse_mode: 'HTML',
                    reply_markup: keyboard
                });
            } else {
                await ctx.replyWithHTML(message, { reply_markup: keyboard });
            }
            
        } catch (error) {
            console.error('Stats error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки статистики');
        }
    }
    
    // Изменение баланса пользователя
    static async changeUserBalance(ctx, userId, amount, reason = '') {
        try {
            const user = await User.findByPk(userId);
            if (!user) {
                return { success: false, error: 'Пользователь не найден' };
            }
            
            const oldBalance = user.gems_balance;
            user.gems_balance += amount;
            await user.save();
            
            // Логируем действие
            await AdminLog.create({
                admin_id: ctx.from.id,
                action: 'CHANGE_BALANCE',
                target_user_id: userId,
                details: `Изменение баланса: ${oldBalance} → ${user.gems_balance} (${amount > 0 ? '+' : ''}${amount}). Причина: ${reason}`
            });
            
            await LoggingService.logAdminAction(
                ctx.from.id,
                'CHANGE_BALANCE',
                userId,
                `Баланс изменен: ${amount} гемов. Новый баланс: ${user.gems_balance}`
            );
            
            return { 
                success: true, 
                data: { 
                    new_balance: user.gems_balance,
                    change: amount
                }
            };
            
        } catch (error) {
            console.error('Change balance error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }
    
    // Изменение уровня админа
    static async changeAdminLevel(ctx, targetUserId, newLevel) {
        try {
            const targetUser = await User.findByPk(targetUserId);
            const admin = await User.findByPk(ctx.from.id);
            
            if (!targetUser) {
                return { success: false, error: 'Пользователь не найден' };
            }
            
            if (newLevel >= admin.admin_level) {
                return { success: false, error: 'Нельзя выдать уровень выше или равный своему' };
            }
            
            const oldLevel = targetUser.admin_level;
            targetUser.admin_level = newLevel;
            await targetUser.save();
            
            // Логируем действие
            await AdminLog.create({
                admin_id: ctx.from.id,
                action: 'CHANGE_ADMIN_LEVEL',
                target_user_id: targetUserId,
                details: `Изменение уровня админа: ${oldLevel} → ${newLevel}`
            });
            
            await LoggingService.logAdminAction(
                ctx.from.id,
                'CHANGE_ADMIN_LEVEL',
                targetUserId,
                `Уровень админа изменен: ${oldLevel} → ${newLevel}`
            );
            
            return { 
                success: true, 
                data: { 
                    user_id: targetUserId,
                    old_level: oldLevel,
                    new_level: newLevel
                }
            };
            
        } catch (error) {
            console.error('Change admin level error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }
    
    // Блокировка пользователя
    static async blockUser(ctx, targetUserId, hours = 24, reason = '') {
        try {
            const targetUser = await User.findByPk(targetUserId);
            if (!targetUser) {
                return { success: false, error: 'Пользователь не найден' };
            }
            
            const blockUntil = new Date(Date.now() + hours * 60 * 60 * 1000);
            targetUser.is_blocked = true;
            targetUser.block_until = blockUntil;
            await targetUser.save();
            
            // Логируем действие
            await AdminLog.create({
                admin_id: ctx.from.id,
                action: 'BLOCK_USER',
                target_user_id: targetUserId,
                details: `Блокировка на ${hours} часов. Причина: ${reason}`
            });
            
            await LoggingService.logAdminAction(
                ctx.from.id,
                'BLOCK_USER',
                targetUserId,
                `Пользователь заблокирован до ${blockUntil.toLocaleString()}. Причина: ${reason}`
            );
            
            return { 
                success: true, 
                data: { 
                    user_id: targetUserId,
                    block_until: blockUntil
                }
            };
            
        } catch (error) {
            console.error('Block user error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }

    // Разблокировка пользователя
    static async unblockUser(ctx, targetUserId) {
        try {
            const targetUser = await User.findByPk(targetUserId);
            if (!targetUser) {
                return { success: false, error: 'Пользователь не найден' };
            }
            
            targetUser.is_blocked = false;
            targetUser.block_until = null;
            await targetUser.save();
            
            // Логируем действие
            await AdminLog.create({
                admin_id: ctx.from.id,
                action: 'UNBLOCK_USER',
                target_user_id: targetUserId,
                details: 'Разблокировка пользователя'
            });
            
            await LoggingService.logAdminAction(
                ctx.from.id,
                'UNBLOCK_USER',
                targetUserId,
                'Пользователь разблокирован'
            );
            
            return { 
                success: true, 
                data: { 
                    user_id: targetUserId
                }
            };
            
        } catch (error) {
            console.error('Unblock user error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }

    // Детальная информация о пользователе
    static async showUserDetails(ctx, userId) {
        try {
            const user = await User.findByPk(userId, {
                include: [
                    {
                        model: UserInventory,
                        include: [NFTItem],
                        where: { is_exchanged: false },
                        required: false
                    },
                    {
                        model: SupportTicket,
                        limit: 5,
                        order: [['created_at', 'DESC']]
                    }
                ]
            });
            
            if (!user) {
                return await ctx.answerCbQuery('❌ Пользователь не найден');
            }
            
            const totalNFTs = user.UserInventories.length;
            const totalGemsValue = user.UserInventories.reduce((sum, item) => 
                sum + item.NFTItem.exchange_rate, 0
            );
            
            let message = `👤 <b>Информация о пользователе</b>\n\n`;
            message += `🆔 ID: ${user.user_id}\n`;
            message += `👤 Username: @${user.username || 'не указан'}\n`;
            message += `💎 Баланс: ${user.gems_balance} гемов\n`;
            message += `👑 Уровень админа: ${user.admin_level}\n`;
            message += `📅 Регистрация: ${user.created_at.toLocaleDateString()}\n\n`;
            
            message += `📦 Инвентарь:\n`;
            message += `• NFT: ${totalNFTs} шт.\n`;
            message += `• Общая стоимость: ${totalGemsValue} гемов\n\n`;
            
            message += `🎫 Последние тикеты:\n`;
            if (user.SupportTickets.length > 0) {
                user.SupportTickets.forEach(ticket => {
                    message += `• ${ticket.status === 'open' ? '🟡' : '🟢'} ${ticket.message.substring(0, 30)}...\n`;
                });
            } else {
                message += `• Нет тикетов\n`;
            }
            
            const keyboard = {
                inline_keyboard: [
                    [
                        { text: '💎 Изменить баланс', callback_data: `admin_user_balance_${userId}` },
                        { text: '👑 Изменить уровень', callback_data: `admin_user_level_${userId}` }
                    ],
                    [
                        { text: '🚫 Заблокировать', callback_data: `admin_user_block_${userId}` },
                        { text: '✅ Разблокировать', callback_data: `admin_user_unblock_${userId}` }
                    ],
                    [
                        { text: '📊 Статистика', callback_data: `admin_user_stats_${userId}` },
                        { text: '🔙 Назад', callback_data: 'admin_users_1' }
                    ]
                ]
            };
            
            await ctx.editMessageText(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
            
        } catch (error) {
            console.error('User details error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки информации');
        }
    }

    // Управление заявками givemedia
    static async manageGiveMediaRequests(ctx, page = 1, status = 'pending') {
        try {
            const limit = 10;
            const offset = (page - 1) * limit;
            
            const { count, rows: requests } = await GiveMediaRequest.findAndCountAll({
                where: { status },
                include: [
                    { model: User, as: 'Requester', attributes: ['user_id', 'username'] },
                    { model: User, as: 'Target', attributes: ['user_id', 'username'] }
                ],
                limit,
                offset,
                order: [['created_at', 'DESC']]
            });
            
            const totalPages = Math.ceil(count / limit);
            
            let message = `📋 <b>Заявки Givemedia</b>\n\n`;
            message += `Статус: ${status}\n`;
            message += `Всего заявок: ${count}\n`;
            message += `Страница: ${page}/${totalPages}\n\n`;
            
            requests.forEach(request => {
                const statusEmoji = request.status === 'approved' ? '✅' : 
                                  request.status === 'rejected' ? '❌' : '⏳';
                message += `${statusEmoji} <b>Заявка #${request.request_id}</b>\n`;
                message += `👤 От: ${request.Requester.username || request.Requester.user_id}\n`;
                message += `🎯 Для: ${request.Target.username || request.Target.user_id}\n`;
                message += `🎫 Промокод: ${request.promo_code}\n`;
                message += `📅 Дата: ${request.created_at.toLocaleDateString()}\n\n`;
            });
            
            const keyboard = {
                inline_keyboard: []
            };
            
            // Фильтры по статусу
            const statusButtons = [
                { text: '⏳ Ожидание', callback_data: 'admin_givemedia_pending_1' },
                { text: '✅ Одобренные', callback_data: 'admin_givemedia_approved_1' },
                { text: '❌ Отклоненные', callback_data: 'admin_givemedia_rejected_1' }
            ];
            keyboard.inline_keyboard.push(statusButtons);
            
            // Навигация
            const navButtons = [];
            if (page > 1) navButtons.push({ 
                text: '⬅️ Назад', 
                callback_data: `admin_givemedia_${status}_${page-1}` 
            });
            if (page < totalPages) navButtons.push({ 
                text: 'Вперед ➡️', 
                callback_data: `admin_givemedia_${status}_${page+1}` 
            });
            if (navButtons.length > 0) keyboard.inline_keyboard.push(navButtons);
            
            keyboard.inline_keyboard.push([
                { text: '🔄 Обновить', callback_data: `admin_givemedia_${status}_${page}` },
                { text: '🔙 Назад', callback_data: 'admin_main' }
            ]);
            
            await ctx.editMessageText(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
            
        } catch (error) {
            console.error('Manage givemedia error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки заявок');
        }
    }

    // Управление кейсами
    static async manageCases(ctx, page = 1) {
        try {
            const limit = 10;
            const offset = (page - 1) * limit;
            
            const { count, rows: cases } = await Case.findAndCountAll({
                include: [{
                    model: NFTItem,
                    through: { attributes: ['drop_chance'] }
                }],
                limit,
                offset,
                order: [['created_at', 'DESC']]
            });
            
            const totalPages = Math.ceil(count / limit);
            
            let message = `🎁 <b>Управление кейсами</b>\n\n`;
            message += `Всего кейсов: ${count}\n`;
            message += `Страница: ${page}/${totalPages}\n\n`;
            
            cases.forEach(caseItem => {
                const status = caseItem.is_visible ? '✅' : '❌';
                message += `${status} <b>${caseItem.name}</b>\n`;
                message += `ID: ${caseItem.case_id} | 💎 ${caseItem.price_gems}\n`;
                message += `NFT: ${caseItem.NFTItems.length} шт.\n\n`;
            });
            
            const keyboard = {
                inline_keyboard: []
            };
            
            // Навигация
            const navButtons = [];
            if (page > 1) navButtons.push({ text: '⬅️ Назад', callback_data: `admin_cases_${page-1}` });
            if (page < totalPages) navButtons.push({ text: 'Вперед ➡️', callback_data: `admin_cases_${page+1}` });
            if (navButtons.length > 0) keyboard.inline_keyboard.push(navButtons);
            
            keyboard.inline_keyboard.push([
                { text: '➕ Создать кейс', callback_data: 'admin_create_case' },
                { text: '✏️ Редактировать', callback_data: 'admin_edit_cases' }
            ]);
            
            keyboard.inline_keyboard.push([
                { text: '🔙 Назад', callback_data: 'admin_main' }
            ]);
            
            await ctx.editMessageText(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
            
        } catch (error) {
            console.error('Manage cases error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки кейсов');
        }
    }

    // Поиск пользователей
    static async searchUsers(ctx, searchQuery) {
        try {
            const users = await User.findAll({
                where: {
                    [sequelize.Op.or]: [
                        { user_id: { [sequelize.Op.like]: `%${searchQuery}%` } },
                        { username: { [sequelize.Op.like]: `%${searchQuery}%` } }
                    ]
                },
                limit: 10,
                order: [['created_at', 'DESC']]
            });
            
            if (users.length === 0) {
                return await ctx.reply('❌ Пользователи не найдены');
            }
            
            let message = `🔍 <b>Результаты поиска:</b> "${searchQuery}"\n\n`;
            
            users.forEach(user => {
                const status = user.is_blocked ? '🚫' : '✅';
                message += `${status} ID: ${user.user_id} | @${user.username || 'N/A'}\n`;
                message += `💎 ${user.gems_balance} | 👑 ${user.admin_level}\n\n`;
            });
            
            const keyboard = {
                inline_keyboard: [
                    [{ text: '🔙 Назад к списку', callback_data: 'admin_users_1' }]
                ]
            };
            
            await ctx.replyWithHTML(message, { reply_markup: keyboard });
            
        } catch (error) {
            console.error('Search users error:', error);
            await ctx.reply('❌ Ошибка поиска пользователей');
        }
    }

    // Получение логов админ-действий
    static async getAdminLogs(ctx, page = 1) {
        try {
            const limit = 10;
            const offset = (page - 1) * limit;
            
            const { count, rows: logs } = await AdminLog.findAndCountAll({
                include: [{
                    model: User,
                    as: 'Admin',
                    attributes: ['username']
                }],
                limit,
                offset,
                order: [['created_at', 'DESC']]
            });
            
            const totalPages = Math.ceil(count / limit);
            
            let message = `📋 <b>Логи админ-действий</b>\n\n`;
            message += `Всего записей: ${count}\n`;
            message += `Страница: ${page}/${totalPages}\n\n`;
            
            logs.forEach(log => {
                message += `👤 ${log.Admin.username || log.admin_id}\n`;
                message += `⚡ ${log.action}\n`;
                message += `🎯 ${log.target_user_id || 'N/A'}\n`;
                message += `📅 ${log.created_at.toLocaleDateString()}\n\n`;
            });
            
            const keyboard = {
                inline_keyboard: []
            };
            
            // Навигация
            const navButtons = [];
            if (page > 1) navButtons.push({ text: '⬅️ Назад', callback_data: `admin_logs_${page-1}` });
            if (page < totalPages) navButtons.push({ text: 'Вперед ➡️', callback_data: `admin_logs_${page+1}` });
            if (navButtons.length > 0) keyboard.inline_keyboard.push(navButtons);
            
            keyboard.inline_keyboard.push([
                { text: '🔙 Назад', callback_data: 'admin_main' }
            ]);
            
            await ctx.editMessageText(message, {
                parse_mode: 'HTML',
                reply_markup: keyboard
            });
            
        } catch (error) {
            console.error('Get admin logs error:', error);
            await ctx.answerCbQuery('❌ Ошибка загрузки логов');
        }
    }
}

module.exports = AdminController;