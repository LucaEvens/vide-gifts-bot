const { Telegraf, Markup, session } = require('telegraf');
const { User, Case, UserInventory, NFTItem, SupportTicket } = require('../models');
const { requireAdminLevel, adminLevels, checkBlocked } = require('../middleware/adminAuth');
const { checkBotRateLimit } = require('../middleware/rateLimit');
const LoggingService = require('../services/loggingService');
const CaseController = require('../controllers/caseController');
const PaymentService = require('../services/paymentService');
const ReferralService = require('../services/referralService');
const DailyRewardService = require('../services/dailyRewardService');
const AchievementService = require('../services/achievementService');
const PromoService = require('../services/promoService');
const EventService = require('../services/eventService');
const { requireAdminLevel, adminLevels, checkBlocked } = require('../middleware/adminAuth');
const { authenticateUser, requireUser } = require('../middleware/auth');

class BotHandlers {
  constructor(bot) {
    this.bot = bot;
    this.setupHandlers();
  }
  setupCommands() {
    // Команда /start
    this.bot.start(this.handleStart.bind(this));

    // Основные команды
    this.bot.command('help', this.handleHelp.bind(this));
    this.bot.command('menu', this.handleMenu.bind(this));
    this.bot.command('balance', this.handleBalance.bind(this));
    this.bot.command('inventory', this.handleInventory.bind(this));
    this.bot.command('cases', this.handleCases.bind(this));
    this.bot.command('referrals', this.handleReferrals.bind(this));
    this.bot.command('daily', this.handleDaily.bind(this));
    this.bot.command('achievements', this.handleAchievements.bind(this));
    this.bot.command('support', this.handleSupport.bind(this));
    this.bot.command('promo', this.handlePromo.bind(this));
    
    // Админ команды
    this.bot.command('admin', this.handleAdmin.bind(this));
    this.bot.command('stats', this.handleStats.bind(this));
    this.bot.command('users', this.handleUsers.bind(this));
}

// Обработчики команд
handleHelp(ctx) {
    const helpMessage = `🎮 <b>Доступные команды:</b>\n\n` +
        `<b>Основные команды:</b>\n` +
        `<code>/start</code> - Начать работу с ботом\n` +
        `<code>/menu</code> - Главное меню\n` +
        `<code>/balance</code> - Мой баланс\n` +
        `<code>/inventory</code> - Мой инвентарь\n` +
        `<code>/cases</code> - Открыть кейсы\n` +
        `<code>/referrals</code> - Реферальная система\n` +
        `<code>/daily</code> - Ежедневная награда\n` +
        `<code>/achievements</code> - Достижения\n` +
        `<code>/support</code> - Техническая поддержка\n` +
        `<code>/promo CODE</code> - Активировать промокод\n\n` +
        `<b>Админ команды:</b>\n` +
        `<code>/admin</code> - Админ панель\n` +
        `<code>/stats</code> - Статистика\n` +
        `<code>/users</code> - Управление пользователями\n\n` +
        `📱 <i>Также вы можете использовать кнопки меню</i>`;

    ctx.replyWithHTML(helpMessage);
}

handleMenu(ctx) {
    // Показываем главное меню как при /start
    this.showMainMenu(ctx);
}

handleBalance(ctx) {
    this.showUserBalance(ctx);
}

handleInventory(ctx) {
    this.showInventory(ctx);
}

handleCases(ctx) {
    this.showCasesMenu(ctx);
}

handleReferrals(ctx) {
    this.showReferrals(ctx);
}

handleDaily(ctx) {
    this.showDailyReward(ctx);
}

handleAchievements(ctx) {
    this.showAchievements(ctx);
}

handleSupport(ctx) {
    ctx.reply('💬 Опишите вашу проблему и мы скоро ответим:');
    ctx.session.waitingForSupport = true;
}

handlePromo(ctx) {
    const code = ctx.message.text.split(' ')[1];
    
    if (!code) {
        return ctx.reply('❌ Использование: <code>/promo CODE</code>\n\nПример: <code>/promo WELCOME100</code>');
    }

    this.activatePromoCode(ctx, code);
}

// Админ команды
handleAdmin(ctx) {
    const { requireAdminLevel } = require('../middleware/adminAuth');
    
    // Проверяем права через middleware
    requireAdminLevel(1)(ctx, async () => {
        const user = ctx.state.user;
        const adminPanel = `👑 <b>Админ панель</b>\n\n` +
                          `Ваш уровень: ${user.admin_level}\n` +
                          `Доступные команды:\n\n` +
                          `<code>/stats</code> - Статистика системы\n` +
                          `<code>/users</code> - Управление пользователями\n` +
                          `<code>/admin</code> - Админ панель с кнопками\n\n` +
                          `Используйте кнопки ниже для удобного управления:`;

        const keyboard = this.createAdminKeyboard(user.admin_level);
        ctx.replyWithHTML(adminPanel, keyboard);
    });
}

handleStats(ctx) {
    const { requireAdminLevel } = require('../middleware/adminAuth');
    
    requireAdminLevel(1)(ctx, async () => {
        const AdminController = require('../controllers/adminController');
        await AdminController.showStats(ctx);
    });
}

handleUsers(ctx) {
    const { requireAdminLevel } = require('../middleware/adminAuth');
    
    requireAdminLevel(7)(ctx, async () => {
        const AdminController = require('../controllers/adminController');
        await AdminController.manageUsers(ctx, 1, '');
    });
}

// Вспомогательные методы
showMainMenu(ctx) {
    const { User } = require('../models');
    
    User.findByPk(ctx.from.id).then(user => {
        const welcomeMessage = `🎁 Добро пожаловать в <b>Vide Gifts</b>!\n\n` +
                              `Ваш баланс: 💎 <b>${user.gems_balance}</b> гемов\n` +
                              `Уровень админа: ${user.admin_level > 0 ? '👑 ' + user.admin_level : '👤 Пользователь'}\n\n` +
                              `Используйте команды или кнопки ниже:`;

        const keyboard = this.createMainKeyboard(user);
        ctx.replyWithHTML(welcomeMessage, keyboard);
    });
}

showUserBalance(ctx) {
    const { User } = require('../models');
    
    User.findByPk(ctx.from.id).then(user => {
        ctx.replyWithHTML(`💰 <b>Ваш баланс:</b>\n\n💎 <b>${user.gems_balance}</b> гемов`);
    });
}

// Обновляем метод setupHandlers чтобы включить команды:
setupHandlers() {
    // Middleware
    this.bot.use(session());
    this.bot.use(checkBlocked);

    // Команды
    this.setupCommands();

    // Остальные обработчики...
    this.setupAdminHandlers();
    this.setupCaseHandlers();
    this.setupInventoryHandlers();
    this.setupPaymentHandlers();
    this.setupSupportHandlers();
    this.setupReferralHandlers();
    this.setupDailyRewardHandlers();
    this.setupAchievementHandlers();
    this.setupPromoHandlers();
    this.setupEventHandlers();
    this.setupCallbackHandlers();
}

  setupHandlers() {
    // Middleware
    this.bot.use(session());
    this.bot.use(checkBlocked);

    // Команды
    this.setupStartHandler();
    this.setupAdminHandlers();
    this.setupCaseHandlers();
    this.setupInventoryHandlers();
    this.setupPaymentHandlers();
    this.setupSupportHandlers();
    this.setupReferralHandlers();
    this.setupDailyRewardHandlers();
    this.setupAchievementHandlers();
    this.setupPromoHandlers();
    this.setupEventHandlers();
    this.setupCallbackHandlers();
  }

  setupStartHandler() {
    this.bot.start(async (ctx) => {
      try {
        const userId = ctx.from.id;
        const startPayload = ctx.startPayload;
        
        let user = await User.findByPk(userId);
        const isNewUser = !user;
        
        if (!user) {
          user = await User.create({
            user_id: userId,
            username: ctx.from.username,
            gems_balance: 0,
            admin_level: userId == process.env.MAIN_ADMIN_ID ? adminLevels.DEVELOPER : 0
          });
        }

        // Обработка реферала
        if (startPayload && startPayload.startsWith('ref_')) {
          const referrerId = parseInt(startPayload.replace('ref_', ''));
          
          if (referrerId && referrerId !== userId) {
            await ReferralService.handleReferral(userId, referrerId);
          }
        }

        // Обновление достижений для нового пользователя
        if (isNewUser) {
          await AchievementService.updateProgress(userId, 'register', 1);
        }

        const welcomeMessage = `🎁 Добро пожаловать в <b>Vide Gifts</b>!\n\n` +
                              `${isNewUser ? '🎉 Вы новый пользователь! ' : ''}` +
                              `Ваш баланс: 💎 <b>${user.gems_balance}</b> гемов\n` +
                              `Уровень админа: ${user.admin_level > 0 ? '👑 ' + user.admin_level : '👤 Пользователь'}\n\n` +
                              `Используйте кнопки ниже для навигации:`;

        const keyboard = Markup.keyboard([
          ['🎮 Открыть кейсы', '📦 Мой инвентарь'],
          ['💎 Купить гемы', '👥 Рефералы'],
          ['🎁 Ежедневная награда', '🏆 Достижения'],
          ['🎪 События', '🆘 Техподдержка'],
          ...(user.admin_level > 0 ? [['👑 Админ панель']] : [])
        ]).resize();

        await ctx.replyWithHTML(welcomeMessage, keyboard);

        if (isNewUser) {
          await LoggingService.logSystemEvent(`Новый пользователь: ${userId} (@${ctx.from.username})`);
        }

      } catch (error) {
        console.error('Start command error:', error);
        await ctx.reply('❌ Произошла ошибка при запуске бота.');
      }
    });
  }

  setupAdminHandlers() {
    this.bot.hears('👑 Админ панель', requireAdminLevel(adminLevels.INTERN), async (ctx) => {
      const user = ctx.state.user;
      
      const adminPanel = `👑 <b>Админ панель</b>\n\n` +
                        `Ваш уровень: ${user.admin_level}\n` +
                        `Доступные команды:`;

      const buttons = [];
      
      if (user.admin_level >= adminLevels.HELPER) {
        buttons.push([Markup.button.callback('📊 Статистика', 'admin_stats')]);
      }
      
      if (user.admin_level >= adminLevels.PR_ASSISTANT) {
        buttons.push([Markup.button.callback('📋 Заявки Givemedia', 'admin_givemedia')]);
        buttons.push([Markup.button.callback('🎫 Промокоды', 'admin_promos')]);
      }
      
      if (user.admin_level >= adminLevels.PROJECT_MANAGER) {
        buttons.push([
          Markup.button.callback('👥 Управление пользователями', 'admin_users'),
          Markup.button.callback('🎁 Управление кейсами', 'admin_cases')
        ]);
        buttons.push([Markup.button.callback('🎪 События', 'admin_events')]);
      }

      buttons.push([Markup.button.callback('🔙 Назад', 'back_to_main')]);

      await ctx.replyWithHTML(adminPanel, Markup.inlineKeyboard(buttons));
    });

    // Админ команды
    this.bot.command('admin', requireAdminLevel(adminLevels.INTERN), async (ctx) => {
      await ctx.replyWithHTML(
        `👑 <b>Админ команды</b>\n\n` +
        `<code>/users</code> - Управление пользователями\n` +
        `<code>/cases</code> - Управление кейсами\n` +
        `<code>/stats</code> - Статистика\n` +
        `<code>/givemedia</code> - Создать заявку\n` +
        `<code>/promo create CODE TYPE VALUE</code> - Создать промокод`
      );
    });
  }

  setupCaseHandlers() {
    this.bot.hears('🎮 Открыть кейсы', checkBotRateLimit('open_cases_menu', 5), async (ctx) => {
      try {
        const cases = await Case.findAll({ 
          where: { is_visible: true },
          order: [['price_gems', 'ASC']]
        });

        if (cases.length === 0) {
          return ctx.reply('❌ На данный момент нет доступных кейсов.');
        }

        let message = '🎁 <b>Доступные кейсы:</b>\n\n';
        const keyboard = [];

        cases.forEach(caseItem => {
          message += `📦 <b>${caseItem.name}</b>\n`;
          message += `💎 Стоимость: ${caseItem.price_gems} гемов\n`;
          message += `🖼️ <a href="${caseItem.image_url}">​</a>\n\n`;

          keyboard.push([
            { 
              text: `🎮 Открыть ${caseItem.name} - 💎${caseItem.price_gems}`,
              callback_data: `open_case_${caseItem.case_id}`
            }
          ]);
        });

        keyboard.push([{ text: '🔙 Назад', callback_data: 'back_to_main' }]);

        await ctx.replyWithHTML(message, {
          disable_web_page_preview: false,
          reply_markup: { inline_keyboard: keyboard }
        });

      } catch (error) {
        console.error('Cases menu error:', error);
        await ctx.reply('❌ Ошибка при загрузке кейсов.');
      }
    });
  }

  setupInventoryHandlers() {
    this.bot.hears('📦 Мой инвентарь', checkBotRateLimit('inventory', 5), async (ctx) => {
      try {
        const inventory = await UserInventory.findAll({
          where: { 
            user_id: ctx.from.id,
            is_exchanged: false 
          },
          include: [NFTItem],
          order: [['acquired_at', 'DESC']]
        });

        if (inventory.length === 0) {
          return ctx.reply('📦 Ваш инвентарь пуст. Откройте кейсы чтобы получить NFT!');
        }

        const webAppUrl = `${process.env.WEBHOOK_URL}/webapp/inventory?user=${ctx.from.id}`;
        
        await ctx.reply('📦 Ваш инвентарь:', Markup.inlineKeyboard([
          [Markup.button.webApp('🎮 Открыть инвентарь', webAppUrl)],
          [Markup.button.callback('🔙 Назад', 'back_to_main')]
        ]));

      } catch (error) {
        console.error('Inventory error:', error);
        await ctx.reply('❌ Ошибка при загрузке инвентаря');
      }
    });
  }

  setupPaymentHandlers() {
    // В разделе setupPaymentHandlers заменяем:

    await handleBuyGems(ctx, data) {
      const gemsAmount = parseInt(data.replace('buy_gems_', ''));
      const userId = ctx.from.id;
      
      const packages = PaymentService.getGemPackages();
      const package = packages.find(p => p.gems === gemsAmount);
      
      if (!package) {
          return ctx.answerCbQuery('❌ Пакет не найден');
      }
      
      const totalGems = package.gems + package.bonus;
      
      const message = `💎 <b>Пакет гемов</b>\n\n` +
                    `Вы выбрали пакет: <b>${totalGems} гемов</b>\n` +
                    `Стоимость: <b>${package.price} RUB</b>\n\n` +
                    `Для покупки:\n` +
                    `1. Перейдите по ссылке ниже\n` +
                    `2. Свяжитесь с администратором\n` +
                    `3. Укажите ваш ID: <code>${userId}</code>\n` +
                    `4. После оплаты гемы будут начислены`;
      
      const keyboard = Markup.inlineKeyboard([
          [Markup.button.url('💳 Перейти к оплате', `${process.env.WEBHOOK_URL}/webhook/payment/info`)],
          [Markup.button.url('📞 Написать админу', 'https://t.me/your_admin')],
          [Markup.button.callback('🔙 Назад', 'buy_gems_menu')]
      ]);
      
      await ctx.replyWithHTML(message, { reply_markup: keyboard });
      await ctx.answerCbQuery();
    }
  }

  setupSupportHandlers() {
    this.bot.hears('🆘 Техподдержка', checkBotRateLimit('support', 3), async (ctx) => {
      await ctx.reply('💬 Опишите вашу проблему и мы скоро ответим:');
      ctx.session.waitingForSupport = true;
    });

    this.bot.on('text', async (ctx) => {
      if (ctx.session.waitingForSupport) {
        try {
          await LoggingService.logSupportRequest(ctx.from.id, ctx.message.text);
          
          await SupportTicket.create({
            user_id: ctx.from.id,
            message: ctx.message.text,
            status: 'open'
          });
          
          await ctx.reply('✅ Ваше сообщение отправлено в поддержку. Мы ответим в ближайшее время.');
          ctx.session.waitingForSupport = false;
        } catch (error) {
          console.error('Support error:', error);
          await ctx.reply('❌ Ошибка при отправке сообщения в поддержку.');
        }
      }
    });
  }

  setupReferralHandlers() {
    this.bot.hears('👥 Рефералы', checkBotRateLimit('referrals', 5), async (ctx) => {
      try {
        const stats = await ReferralService.getReferralStats(ctx.from.id);
        
        if (!stats.success) {
          return ctx.reply('❌ Ошибка при загрузке реферальной статистики.');
        }

        const message = `👥 <b>Реферальная система</b>\n\n` +
                       `🔗 <b>Ваша реферальная ссылка:</b>\n` +
                       `<code>${stats.data.referral_link}</code>\n\n` +
                       `📊 <b>Статистика:</b>\n` +
                       `• Приглашено пользователей: ${stats.data.total_referrals}\n` +
                       `• Всего заработано: 💎 ${stats.data.total_bonus} гемов\n\n` +
                       `💎 <b>Бонусы:</b>\n` +
                       `• Вы получаете: ${ReferralService.REFERRAL_BONUS} гемов за каждого приглашенного\n` +
                       `• Друг получает: ${ReferralService.WELCOME_BONUS} гемов при регистрации`;

        const keyboard = Markup.inlineKeyboard([
          [Markup.button.url('📱 Поделиться ссылкой', `https://t.me/share/url?url=${encodeURIComponent(stats.data.referral_link)}&text=Присоединяйся%20к%20Vide%20Gifts!`)],
          [Markup.button.callback('📊 Топ рефереров', 'top_referrers')],
          [Markup.button.callback('🔙 Назад', 'back_to_main')]
        ]);

        await ctx.replyWithHTML(message, keyboard);

      } catch (error) {
        console.error('Referrals command error:', error);
        await ctx.reply('❌ Ошибка при загрузке реферальной информации.');
      }
    });
  }

  setupDailyRewardHandlers() {
    this.bot.hears('🎁 Ежедневная награда', checkBotRateLimit('daily_reward', 3), async (ctx) => {
      try {
        const stats = await DailyRewardService.getRewardStats(ctx.from.id);
        
        if (!stats.success) {
          return ctx.reply('❌ Ошибка при загрузке информации о наградах.');
        }

        const { data } = stats;
        
        let message = `🎁 <b>Ежедневные награды</b>\n\n`;
        message += `📊 <b>Статистика:</b>\n`;
        message += `• Текущий стрик: ${data.current_streak} дней\n`;
        message += `• Всего получено: 💎 ${data.total_claimed} гемов\n\n`;

        if (data.can_claim) {
          message += `🎉 <b>Вы можете получить награду!</b>\n`;
          message += `Сегодняшняя награда: 💎 ${data.next_reward} гемов\n\n`;
          message += `Нажмите кнопку ниже чтобы получить награду:`;
        } else {
          message += `⏳ <b>Следующая награда через:</b> ${data.hours_until_next} часов\n`;
          message += `Размер награды: 💎 ${data.next_reward} гемов\n\n`;
          message += `Возвращайтесь завтра!`;
        }

        const keyboard = Markup.inlineKeyboard([
          data.can_claim ? 
            [Markup.button.callback('🎁 Получить награду', 'claim_daily_reward')] :
            [Markup.button.callback('🔄 Обновить', 'daily_reward_info')],
          [Markup.button.callback('📊 График наград', 'reward_schedule')],
          [Markup.button.callback('🔙 Назад', 'back_to_main')]
        ]);

        await ctx.replyWithHTML(message, keyboard);

      } catch (error) {
        console.error('Daily reward command error:', error);
        await ctx.reply('❌ Ошибка при загрузке информации о наградах.');
      }
    });
  }

  setupAchievementHandlers() {
    this.bot.hears('🏆 Достижения', checkBotRateLimit('achievements', 5), async (ctx) => {
      try {
        const result = await AchievementService.getUserAchievements(ctx.from.id);
        
        if (!result.success) {
          return ctx.reply('❌ Ошибка при загрузке достижений.');
        }

        const completed = result.data.filter(a => a.completed);
        const inProgress = result.data.filter(a => !a.completed && !a.is_hidden);
        
        let message = `🏆 <b>Достижения</b>\n\n`;
        message += `📊 Прогресс: ${completed.length}/${result.data.length}\n\n`;

        if (completed.length > 0) {
          message += `✅ <b>Завершенные:</b>\n`;
          completed.forEach(achievement => {
            const rewardStatus = achievement.reward_claimed ? '✅' : '💎';
            message += `${achievement.icon} ${achievement.name} ${rewardStatus}\n`;
          });
          message += `\n`;
        }

        if (inProgress.length > 0) {
          message += `🔄 <b>В процессе:</b>\n`;
          inProgress.forEach(achievement => {
            const percent = Math.round((achievement.progress / achievement.target) * 100);
            message += `${achievement.icon} ${achievement.name}\n`;
            message += `└─ ${achievement.progress}/${achievement.target} (${percent}%)\n`;
          });
        }

        const keyboard = Markup.inlineKeyboard([
          [Markup.button.callback('🎁 Забрать все награды', 'claim_all_achievements')],
          [Markup.button.callback('🔄 Обновить', 'achievements_list')],
          [Markup.button.callback('🔙 Назад', 'back_to_main')]
        ]);

        await ctx.replyWithHTML(message, { reply_markup: keyboard });

      } catch (error) {
        console.error('Achievements command error:', error);
        await ctx.reply('❌ Ошибка при загрузке достижений.');
      }
    });

    this.bot.command('achievements', async (ctx) => {
      await this.bot.telegram.sendMessage(ctx.chat.id, '🏆 Достижения', {
        reply_markup: {
          keyboard: [['🏆 Достижения']],
          resize_keyboard: true
        }
      });
    });
  }

  setupPromoHandlers() {
    this.bot.command('promo', async (ctx) => {
      const code = ctx.message.text.split(' ')[1];
      
      if (!code) {
        return ctx.reply('❌ Использование: /promo <код>');
      }

      try {
        const result = await PromoService.activatePromoCode(ctx.from.id, code);
        
        if (result.success) {
          await ctx.replyWithHTML(
            `🎉 <b>Промокод активирован!</b>\n\n` +
            `Код: <code>${code}</code>\n` +
            `Награда: ${result.data.reward}\n` +
            `Новый баланс: 💎 ${result.data.new_balance} гемов`
          );
        } else {
          await ctx.reply(`❌ ${result.error}`);
        }
      } catch (error) {
        console.error('Promo command error:', error);
        await ctx.reply('❌ Ошибка при активации промокода.');
      }
    });
  }

  setupEventHandlers() {
    this.bot.hears('🎪 События', checkBotRateLimit('events', 5), async (ctx) => {
      try {
        const result = await EventService.getActiveEvents();
        
        if (!result.success) {
          return ctx.reply('❌ Ошибка при загрузке событий.');
        }

        if (result.data.length === 0) {
          return ctx.reply('📅 На данный момент нет активных событий. Следите за обновлениями!');
        }

        let message = `🎪 <b>Активные события</b>\n\n`;
        
        result.data.forEach(event => {
          const daysLeft = Math.ceil((event.end_date - new Date()) / (1000 * 60 * 60 * 24));
          message += `🎯 <b>${event.name}</b>\n`;
          message += `${event.description}\n`;
          message += `⏰ Осталось: ${daysLeft} дней\n`;
          message += `${EventService.getEventBonusText(event)}\n\n`;
        });

        await ctx.replyWithHTML(message);

      } catch (error) {
        console.error('Events command error:', error);
        await ctx.reply('❌ Ошибка при загрузке событий.');
      }
    });
  }

  setupCallbackHandlers() {
    this.bot.on('callback_query', async (ctx) => {
      const data = ctx.callbackQuery.data;
      
      try {
        if (data === 'back_to_main') {
          await ctx.deleteMessage();
          await ctx.answerCbQuery();
          return;
        }
        
        if (data.startsWith('open_case_')) {
          await this.handleOpenCase(ctx, data);
        } else if (data.startsWith('buy_gems_')) {
          await this.handleBuyGems(ctx, data);
        } else if (data.startsWith('claim_daily_reward')) {
          await this.handleDailyReward(ctx);
        } else if (data.startsWith('givemedia_')) {
          await this.handleGiveMediaModeration(ctx, data);
        } else if (data.startsWith('admin_')) {
          await this.handleAdminCallbacks(ctx, data);
        }
        
        await ctx.answerCbQuery();
      } catch (error) {
        console.error('Callback error:', error);
        await ctx.answerCbQuery('❌ Ошибка');
      }
    });
  }

  async handleOpenCase(ctx, data) {
    const caseId = parseInt(data.replace('open_case_', ''));
    const userId = ctx.from.id;
    
    const result = await CaseController.openCase(userId, caseId);
    
    if (result.success) {
      const { nft, case: caseItem, remaining_balance } = result.data;
      
      let message = '🎉 <b>Поздравляем!</b>\n\n';
      message += `Вы открыли кейс "<b>${caseItem.name}</b>" и получили:\n\n`;
      message += `🎁 <b>${nft.name}</b>\n`;
      message += `📊 Редкость: ${nft.rarity}\n`;
      message += `💎 Стоимость обмена: ${nft.exchange_rate} гемов\n\n`;
      message += `Ваш баланс: 💎 <b>${remaining_balance}</b> гемов`;

      if (nft.image_url) {
        await ctx.replyWithPhoto(nft.image_url, {
          caption: message,
          parse_mode: 'HTML'
        });
      } else {
        await ctx.replyWithHTML(message);
      }
      
      await ctx.answerCbQuery('🎉 Кейс успешно открыт!');
      
    } else {
      await ctx.answerCbQuery(`❌ ${result.error}`);
    }
  }

  async handleBuyGems(ctx, data) {
    const gemsAmount = parseInt(data.replace('buy_gems_', ''));
    const userId = ctx.from.id;
    
    const packages = PaymentService.getGemPackages();
    const package = packages.find(p => p.gems === gemsAmount);
    
    if (!package) {
      return ctx.answerCbQuery('❌ Пакет не найден');
    }
    
    const result = await PaymentService.createPayment(userId, package.price, package.gems);
    
    if (result.success) {
      await ctx.reply(
        `💎 Для покупки ${package.gems} гемов за ${package.price} RUB перейдите по ссылке:\n\n` +
        `${result.data.confirmation_url}\n\n` +
        `После успешной оплаты гемы будут автоматически зачислены на ваш счет.`
      );
    } else {
      await ctx.reply('❌ Ошибка при создании платежа. Попробуйте позже.');
    }
  }

  async handleDailyReward(ctx) {
    const result = await DailyRewardService.claimReward(ctx.from.id);
    
    if (result.success) {
      await ctx.editMessageText(
        `🎉 <b>Награда получена!</b>\n\n` +
        `Получено: 💎 ${result.data.amount} гемов\n` +
        `Новый стрик: ${result.data.streak} дней\n` +
        `Общий баланс: 💎 ${result.data.new_balance} гемов\n\n` +
        `Следующая награда: 💎 ${result.data.next_reward} гемов`,
        { parse_mode: 'HTML' }
      );
    } else {
      await ctx.answerCbQuery(`❌ ${result.error}`);
    }
  }

  async handleGiveMediaModeration(ctx, data) {
    const [_, action, requestId] = data.split('_');
    const { GiveMediaRequest, User } = require('../models');
    
    try {
      const request = await GiveMediaRequest.findByPk(requestId);
      if (!request || request.status !== 'pending') {
        return ctx.answerCbQuery('Заявка уже обработана');
      }

      const moderator = await User.findByPk(ctx.from.id);
      if (moderator.admin_level < adminLevels.DEPUTY_PR_MANAGER) {
        return ctx.answerCbQuery('Недостаточно прав');
      }

      if (action === 'approve') {
        request.status = 'approved';
        request.admin_id = ctx.from.id;
        request.boost_expires = new Date(Date.now() + 3 * 60 * 60 * 1000);
        request.initial_gems = 100;
        
        const targetUser = await User.findByPk(request.target_user_id);
        if (targetUser) {
          targetUser.gems_balance += request.initial_gems;
          await targetUser.save();
        }
        
        await ctx.editMessageText(`✅ Заявка одобрена модератором ${ctx.from.id}`);
        await LoggingService.logAdminAction(
          ctx.from.id, 
          'APPROVE_GIVEMEDIA', 
          request.target_user_id, 
          `Заявка ${requestId}`
        );
        
      } else if (action === 'reject') {
        request.status = 'rejected';
        request.admin_id = ctx.from.id;
        
        await ctx.editMessageText(`❌ Заявка отклонена модератором ${ctx.from.id}`);
        await LoggingService.logAdminAction(
          ctx.from.id, 
          'REJECT_GIVEMEDIA', 
          request.target_user_id, 
          `Заявка ${requestId}`
        );
      }
      
      await request.save();
      
    } catch (error) {
      console.error('GiveMedia moderation error:', error);
      await ctx.answerCbQuery('Ошибка при обработке заявки');
    }
  }

  async handleAdminCallbacks(ctx, data) {
    // Обработка админ callback'ов
    if (data === 'admin_stats') {
      const AdminController = require('../controllers/adminController');
      await AdminController.showStats(ctx);
    }
    // Добавьте другие админ обработчики по необходимости
  }
}

module.exports = BotHandlers;