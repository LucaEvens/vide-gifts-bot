const { User } = require('../models');

// Базовая аутентификация пользователя
const authenticateUser = async (ctx, next) => {
    try {
        const userId = ctx.from?.id;
        
        if (!userId) {
            return await next();
        }
        
        let user = await User.findByPk(userId);
        
        if (!user) {
            user = await User.create({
                user_id: userId,
                username: ctx.from.username,
                gems_balance: 0,
                admin_level: 0
            });
        }
        
        ctx.state.user = user;
        await next();
        
    } catch (error) {
        console.error('Authentication error:', error);
        await next();
    }
};

// Проверка что пользователь существует
const requireUser = async (ctx, next) => {
    if (!ctx.state.user) {
        if (ctx.updateType === 'message') {
            await ctx.reply('❌ Пользователь не найден. Используйте /start для регистрации.');
        }
        return;
    }
    
    await next();
};

module.exports = {
    authenticateUser,
    requireUser
};