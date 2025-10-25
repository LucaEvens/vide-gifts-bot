const { User } = require('../models');

const adminLevels = {
  INTERN: 1,
  HELPER: 2,
  PR_ASSISTANT: 3,
  SENIOR_PR_ASSISTANT: 4,
  DEPUTY_PR_MANAGER: 5,
  PR_MANAGER: 6,
  PROJECT_MANAGER: 7,
  DEVELOPER: 8
};

const requireAdminLevel = (minLevel) => {
  return async (ctx, next) => {
    try {
      const user = await User.findByPk(ctx.from.id);
      
      if (!user || user.admin_level < minLevel || user.is_blocked) {
        if (ctx.updateType === 'message') {
          await ctx.reply('❌ У вас недостаточно прав для выполнения этой команды.');
        }
        return;
      }
      
      ctx.state.user = user;
      await next();
    } catch (error) {
      console.error('Admin auth error:', error);
      if (ctx.updateType === 'message') {
        await ctx.reply('❌ Ошибка проверки прав доступа.');
      }
    }
  };
};

const checkBlocked = async (ctx, next) => {
  try {
    const user = await User.findByPk(ctx.from.id);
    
    if (user && user.is_blocked) {
      const now = new Date();
      if (user.block_until && user.block_until > now) {
        await ctx.reply('🚫 Ваш аккаунт заблокирован.');
        return;
      } else if (user.block_until && user.block_until <= now) {
        // Разблокировка пользователя
        user.is_blocked = false;
        user.block_until = null;
        await user.save();
      }
    }
    
    await next();
  } catch (error) {
    console.error('Block check error:', error);
    await next();
  }
};

module.exports = {
  requireAdminLevel,
  adminLevels,
  checkBlocked
};