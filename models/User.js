const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    user_id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      allowNull: false
    },
    username: {
      type: DataTypes.STRING,
      allowNull: true
    },
    gems_balance: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    admin_level: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    is_blocked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    block_until: {
      type: DataTypes.DATE,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'users',
    timestamps: false
  });

  return User;
};