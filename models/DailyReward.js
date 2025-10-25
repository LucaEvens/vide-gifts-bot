const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const DailyReward = sequelize.define('DailyReward', {
    reward_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    streak: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    last_claim: {
      type: DataTypes.DATE,
      allowNull: true
    },
    total_claimed: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'daily_rewards',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['user_id']
      }
    ]
  });

  return DailyReward;
};