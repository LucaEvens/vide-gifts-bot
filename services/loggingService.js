const { Telegraf } = require('telegraf');
const bot = new Telegraf(process.env.BOT_TOKEN);

class LoggingService {
  static async logToChat(chatId, message, extra = {}) {
    try {
      await bot.telegram.sendMessage(chatId, message, {
        parse_mode: 'HTML',
        ...extra
      });
      return true;
    } catch (error) {
      console.error('Logging error:', error);
      return false;
    }
  }

  static async logAdminAction(adminId, action, targetUserId, details) {
    const message = `👤 <b>Админ действие</b>\n\n` +
                   `🆔 Админ: <code>${adminId}</code>\n` +
                   `⚡ Действие: ${action}\n` +
                   `🎯 Цель: <code>${targetUserId || 'N/A'}</code>\n` +
                   `📝 Детали: ${details}\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.ADMIN_LOG_CHAT_ID, message);
    
    if (!success) {
      console.log('Admin action log (failed to send to Telegram):', { adminId, action, targetUserId, details });
    }
    
    return success;
  }

  static async logSupportRequest(userId, messageText) {
    const logMessage = `🆘 <b>Новый запрос в поддержку</b>\n\n` +
                      `👤 Пользователь: <code>${userId}</code>\n` +
                      `💬 Сообщение: ${messageText}\n` +
                      `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SUPPORT_CHAT_ID, logMessage);
    
    if (!success) {
      console.log('Support request log (failed to send to Telegram):', { userId, message: messageText });
    }
    
    return success;
  }

  static async logGiveMediaRequest(request) {
    const message = `📋 <b>Новая заявка /givemedia</b>\n\n` +
                   `🆔 ID заявки: <code>${request.request_id}</code>\n` +
                   `👤 Пользователь: <code>${request.user_id}</code>\n` +
                   `🎯 Целевой пользователь: <code>${request.target_user_id}</code>\n` +
                   `🎫 Промокод: <code>${request.promo_code}</code>\n` +
                   `📎 Медиа: ${request.media_link}\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.GIVEMEDIA_CHAT_ID, message, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: '✅ Подтвердить', callback_data: `givemedia_approve_${request.request_id}` },
            { text: '❌ Отклонить', callback_data: `givemedia_reject_${request.request_id}` }
          ]
        ]
      }
    });
    
    if (!success) {
      console.log('GiveMedia request log (failed to send to Telegram):', request);
    }
    
    return success;
  }

  static async logSystemEvent(message) {
    const formattedMessage = `⚙️ <b>Системное событие</b>\n\n${message}\n\n⏰ ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, formattedMessage);
    
    if (!success) {
      console.log('System event log (failed to send to Telegram):', message);
    }
    
    return success;
  }

  static async logPaymentEvent(userId, amount, description) {
    const message = `💳 <b>Платежное событие</b>\n\n` +
                   `👤 Пользователь: <code>${userId}</code>\n` +
                   `💎 Сумма: ${amount} гемов\n` +
                   `📝 Описание: ${description}\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, message);
    
    if (!success) {
      console.log('Payment event log (failed to send to Telegram):', { userId, amount, description });
    }
    
    return success;
  }

  static async logCaseOpening(userId, caseId, nftId, caseName, nftName) {
    const message = `🎁 <b>Открытие кейса</b>\n\n` +
                   `👤 Пользователь: <code>${userId}</code>\n` +
                   `📦 Кейс: ${caseName} (ID: ${caseId})\n` +
                   `🎁 Выпавший NFT: ${nftName} (ID: ${nftId})\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, message);
    
    if (!success) {
      console.log('Case opening log (failed to send to Telegram):', { userId, caseId, nftId, caseName, nftName });
    }
    
    return success;
  }

  static async logError(error, context = {}) {
    const message = `🚨 <b>Системная ошибка</b>\n\n` +
                   `❌ Ошибка: ${error.message}\n` +
                   `📁 Контекст: ${JSON.stringify(context, null, 2)}\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}\n\n` +
                   `<code>${error.stack}</code>`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, message);
    
    if (!success) {
      console.error('Error log (failed to send to Telegram):', error, context);
    }
    
    return success;
  }

  static async logUserRegistration(userId, username) {
    const message = `👤 <b>Новая регистрация</b>\n\n` +
                   `🆔 ID: <code>${userId}</code>\n` +
                   `👤 Username: @${username || 'не указан'}\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, message);
    
    if (!success) {
      console.log('User registration log (failed to send to Telegram):', { userId, username });
    }
    
    return success;
  }

  static async logReferralBonus(referrerId, referredId, bonusAmount) {
    const message = `👥 <b>Реферальный бонус</b>\n\n` +
                   `👤 Реферер: <code>${referrerId}</code>\n` +
                   `👤 Приглашенный: <code>${referredId}</code>\n` +
                   `💎 Бонус: ${bonusAmount} гемов\n` +
                   `⏰ Время: ${new Date().toLocaleString('ru-RU')}`;
    
    const success = await this.logToChat(process.env.SYSTEM_LOG_CHAT_ID, message);
    
    if (!success) {
      console.log('Referral bonus log (failed to send to Telegram):', { referrerId, referredId, bonusAmount });
    }
    
    return success;
  }
}

module.exports = LoggingService;