const { Sequelize, Op } = require('sequelize');
const UserModel = require('./User');
const CaseModel = require('./Case');
const NFTItemModel = require('./NFTItem');
const CaseDropModel = require('./CaseDrop');
const UserInventoryModel = require('./UserInventory');
const AdminLogModel = require('./AdminLog');
const SupportTicketModel = require('./SupportTicket');
const GiveMediaRequestModel = require('./GiveMediaRequest');
const ReferralModel = require('./Referral');
const DailyRewardModel = require('./DailyReward');
const AchievementModel = require('./Achievement');
const UserAchievementModel = require('./UserAchievement');
const EventModel = require('./Event');
const PromoCodeModel = require('./PromoCode');
const PromoUseModel = require('./PromoUse');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 20,
      min: 0,
      acquire: 60000,
      idle: 10000
    },
    retry: {
      match: [
        /ETIMEDOUT/,
        /EHOSTUNREACH/,
        /ECONNRESET/,
        /ECONNREFUSED/,
        /ETIMEDOUT/,
        /ESOCKETTIMEDOUT/,
        /EHOSTUNREACH/,
        /EPIPE/,
        /EAI_AGAIN/,
        /SequelizeConnectionError/,
        /SequelizeConnectionRefusedError/,
        /SequelizeHostNotFoundError/,
        /SequelizeHostNotReachableError/,
        /SequelizeInvalidConnectionError/,
        /SequelizeConnectionTimedOutError/
      ],
      max: 3
    }
  }
);

// Инициализация моделей
const User = UserModel(sequelize);
const Case = CaseModel(sequelize);
const NFTItem = NFTItemModel(sequelize);
const CaseDrop = CaseDropModel(sequelize);
const UserInventory = UserInventoryModel(sequelize);
const AdminLog = AdminLogModel(sequelize);
const SupportTicket = SupportTicketModel(sequelize);
const GiveMediaRequest = GiveMediaRequestModel(sequelize);
const Referral = ReferralModel(sequelize);
const DailyReward = DailyRewardModel(sequelize);
const Achievement = AchievementModel(sequelize);
const UserAchievement = UserAchievementModel(sequelize);
const Event = EventModel(sequelize);
const PromoCode = PromoCodeModel(sequelize);
const PromoUse = PromoUseModel(sequelize);

// Определение ассоциаций
User.hasMany(UserInventory, { foreignKey: 'user_id', as: 'UserInventories' });
UserInventory.belongsTo(User, { foreignKey: 'user_id' });
UserInventory.belongsTo(NFTItem, { foreignKey: 'nft_id' });

User.hasMany(SupportTicket, { foreignKey: 'user_id', as: 'SupportTickets' });
SupportTicket.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(AdminLog, { foreignKey: 'admin_id', as: 'AdminActions' });
AdminLog.belongsTo(User, { foreignKey: 'admin_id', as: 'Admin' });

User.hasMany(GiveMediaRequest, { foreignKey: 'user_id', as: 'GiveMediaRequests' });
GiveMediaRequest.belongsTo(User, { foreignKey: 'user_id', as: 'Requester' });
GiveMediaRequest.belongsTo(User, { foreignKey: 'target_user_id', as: 'Target' });

User.hasMany(Referral, { foreignKey: 'referrer_id', as: 'ReferralsMade' });
User.hasMany(Referral, { foreignKey: 'referred_id', as: 'ReferralReceived' });
Referral.belongsTo(User, { foreignKey: 'referrer_id', as: 'Referrer' });
Referral.belongsTo(User, { foreignKey: 'referred_id', as: 'Referred' });

User.hasOne(DailyReward, { foreignKey: 'user_id', as: 'DailyReward' });
DailyReward.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(UserAchievement, { foreignKey: 'user_id', as: 'UserAchievements' });
UserAchievement.belongsTo(User, { foreignKey: 'user_id' });
UserAchievement.belongsTo(Achievement, { foreignKey: 'achievement_id' });

Achievement.hasMany(UserAchievement, { foreignKey: 'achievement_id', as: 'UserAchievements' });

Case.belongsToMany(NFTItem, { 
  through: CaseDrop, 
  foreignKey: 'case_id',
  as: 'NFTItems'
});
NFTItem.belongsToMany(Case, { 
  through: CaseDrop, 
  foreignKey: 'nft_id',
  as: 'Cases'
});

CaseDrop.belongsTo(Case, { foreignKey: 'case_id' });
CaseDrop.belongsTo(NFTItem, { foreignKey: 'nft_id' });

PromoCode.hasMany(PromoUse, { foreignKey: 'promo_id', as: 'PromoUses' });
PromoUse.belongsTo(PromoCode, { foreignKey: 'promo_id' });
PromoUse.belongsTo(User, { foreignKey: 'user_id' });

// Scopes
User.addScope('active', {
  where: {
    is_blocked: false
  }
});

User.addScope('admins', {
  where: {
    admin_level: {
      [Op.gt]: 0
    }
  }
});

Case.addScope('visible', {
  where: {
    is_visible: true
  }
});

SupportTicket.addScope('open', {
  where: {
    status: 'open'
  }
});

// Экспорт
module.exports = {
  sequelize,
  Sequelize,
  Op,
  User,
  Case,
  NFTItem,
  CaseDrop,
  UserInventory,
  AdminLog,
  SupportTicket,
  GiveMediaRequest,
  Referral,
  DailyReward,
  Achievement,
  UserAchievement,
  Event,
  PromoCode,
  PromoUse
};