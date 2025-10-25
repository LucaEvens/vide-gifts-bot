const { Telegraf, Markup } = require('telegraf');
const { User } = require('../models');

class TelegramService {
  constructor(bot) {
    this.bot = bot;
  }

  // Отправка сообщения пользователю
  async sendMessage(userId, message, options = {}) {
    try {
      await this.bot.telegram.sendMessage(userId, message, {
        parse_mode: 'HTML',
        ...options
      });
      return true;
    } catch (error) {
      console.error(`Send message error for user ${userId}:`, error.message);
      return false;
    }
  }

  // Отправка сообщения с клавиатурой
  async sendMessageWithKeyboard(userId, message, keyboard) {
    try {
      await this.bot.telegram.sendMessage(userId, message, {
        parse_mode: 'HTML',
        reply_markup: keyboard
      });
      return true;
    } catch (error) {
      console.error(`Send message with keyboard error for user ${userId}:`, error.message);
      return false;
    }
  }

  // Отправка фото
  async sendPhoto(userId, photoUrl, caption = '', options = {}) {
    try {
      await this.bot.telegram.sendPhoto(userId, photoUrl, {
        caption,
        parse_mode: 'HTML',
        ...options
      });
      return true;
    } catch (error) {
      console.error(`Send photo error for user ${userId}:`, error.message);
      return false;
    }
  }

  // Редактирование сообщения
  async editMessage(chatId, messageId, newText, options = {}) {
    try {
      await this.bot.telegram.editMessageText(chatId, messageId, null, newText, {
        parse_mode: 'HTML',
        ...options
      });
      return true;
    } catch (error) {
      console.error(`Edit message error:`, error.message);
      return false;
    }
  }

  // Удаление сообщения
  async deleteMessage(chatId, messageId) {
    try {
      await this.bot.telegram.deleteMessage(chatId, messageId);
      return true;
    } catch (error) {
      console.error(`Delete message error:`, error.message);
      return false;
    }
  }

  // Ответ на callback query
  async answerCallbackQuery(callbackQueryId, text = '', showAlert = false) {
    try {
      await this.bot.telegram.answerCbQuery(callbackQueryId, {
        text,
        show_alert: showAlert
      });
      return true;
    } catch (error) {
      console.error(`Answer callback query error:`, error.message);
      return false;
    }
  }

  // Получение информации о пользователе
  async getUserProfile(userId) {
    try {
      const user = await this.bot.telegram.getChat(userId);
      return {
        success: true,
        data: user
      };
    } catch (error) {
      console.error(`Get user profile error for ${userId}:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Создание основной клавиатуры
  createMainKeyboard(user) {
    const buttons = [
      ['🎮 Открыть кейсы', '📦 Мой инвентарь'],
      ['💎 Купить гемы', '👥 Рефералы'],
      ['🎁 Ежедневная награда', '🏆 Достижения'],
      ['🎪 События', '🆘 Техподдержка']
    ];

    if (user && user.admin_level > 0) {
      buttons.push(['👑 Админ панель']);
    }

    return Markup.keyboard(buttons).resize();
  }

  // Создание inline клавиатуры для кейсов
  createCasesKeyboard(cases) {
    const buttons = cases.map(caseItem => [
      Markup.button.callback(
        `🎮 ${caseItem.name} - 💎${caseItem.price_gems}`,
        `open_case_${caseItem.case_id}`
      )
    ]);

    buttons.push([Markup.button.callback('🔙 Назад', 'back_to_main')]);

    return Markup.inlineKeyboard(buttons);
  }

  // Создание inline клавиатуры для пакетов гемов
  createGemsPackagesKeyboard(packages) {
    const buttons = packages.map(pkg => [
      Markup.button.callback(
        `💎 ${pkg.gems + pkg.bonus} гемов - ${pkg.price} RUB`,
        `buy_gems_${pkg.gems}`
      )
    ]);

    buttons.push([Markup.button.callback('🔙 Назад', 'back_to_main')]);

    return Markup.inlineKeyboard(buttons);
  }

  // Создание клавиатуры для админ панели
  createAdminKeyboard(adminLevel) {
    const buttons = [];

    if (adminLevel >= 1) {
      buttons.push([Markup.button.callback('📊 Статистика', 'admin_stats')]);
    }

    if (adminLevel >= 3) {
      buttons.push([Markup.button.callback('📋 Заявки Givemedia', 'admin_givemedia')]);
    }

    if (adminLevel >= 5) {
      buttons.push([
        Markup.button.callback('👥 Управление пользователями', 'admin_users'),
        Markup.button.callback('🎁 Управление кейсами', 'admin_cases')
      ]);
    }

    if (adminLevel >= 7) {
      buttons.push([Markup.button.callback('⚙️ Системные настройки', 'admin_settings')]);
    }

    buttons.push([Markup.button.callback('🔙 Назад', 'back_to_main')]);

    return Markup.inlineKeyboard(buttons);
  }

  // Проверка, является ли пользователь админом
  async isUserAdmin(userId) {
    try {
      const user = await User.findByPk(userId);
      return user && user.admin_level > 0;
    } catch (error) {
      console.error(`Check admin status error for ${userId}:`, error.message);
      return false;
    }
  }

  // Получение уровня админа
  async getAdminLevel(userId) {
    try {
      const user = await User.findByPk(userId);
      return user ? user.admin_level : 0;
    } catch (error) {
      console.error(`Get admin level error for ${userId}:`, error.message);
      return 0;
    }
  }

  // Массовая рассылка сообщений
  async broadcastMessage(message, userFilter = {}) {
    try {
      const users = await User.findAll({
        where: userFilter,
        attributes: ['user_id']
      });

      let successCount = 0;
      let failCount = 0;

      for (const user of users) {
        const success = await this.sendMessage(user.user_id, message);
        if (success) {
          successCount++;
          // Задержка чтобы не превысить лимиты Telegram
          await new Promise(resolve => setTimeout(resolve, 100));
        } else {
          failCount++;
        }
      }

      return {
        success: true,
        data: {
          total: users.length,
          success: successCount,
          failed: failCount
        }
      };

    } catch (error) {
      console.error('Broadcast error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Отправка уведомления админам
  async notifyAdmins(minLevel, message) {
    try {
      const admins = await User.findAll({
        where: {
          admin_level: { [sequelize.Op.gte]: minLevel },
          is_blocked: false
        }
      });

      let successCount = 0;
      for (const admin of admins) {
        const success = await this.sendMessage(admin.user_id, `👑 ${message}`);
        if (success) successCount++;
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      return {
        success: true,
        data: {
          notified: successCount,
          total: admins.length
        }
      };

    } catch (error) {
      console.error('Admin notification error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Проверка доступности бота для пользователя
  async isUserAccessible(userId) {
    try {
      // Пробуем отправить пустое сообщение (будет ошибка если пользователь заблокировал бота)
      await this.bot.telegram.getChat(userId);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Получение информации о чате
  async getChatInfo(chatId) {
    try {
      const chat = await this.bot.telegram.getChat(chatId);
      return {
        success: true,
        data: chat
      };
    } catch (error) {
      console.error(`Get chat info error for ${chatId}:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = TelegramService;