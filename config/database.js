const { sequelize } = require('../models');

class Database {
  static async connect() {
    try {
      await sequelize.authenticate();
      console.log('✅ База данных подключена успешно');
      return true;
    } catch (error) {
      console.error('❌ Ошибка подключения к базе данных:', error);
      return false;
    }
  }

  static async sync(force = false) {
    try {
      await sequelize.sync({ force });
      console.log('✅ Модели синхронизированы');
      return true;
    } catch (error) {
      console.error('❌ Ошибка синхронизации моделей:', error);
      return false;
    }
  }

  static async close() {
    try {
      await sequelize.close();
      console.log('✅ Соединение с базой данных закрыто');
      return true;
    } catch (error) {
      console.error('❌ Ошибка закрытия соединения:', error);
      return false;
    }
  }

  static getConnection() {
    return sequelize;
  }
}

module.exports = Database;