const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Achievement = sequelize.define('Achievement', {
    achievement_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    icon: {
      type: DataTypes.STRING,
      allowNull: false
    },
    reward_gems: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    condition_type: {
      type: DataTypes.STRING,
      allowNull: false
    },
    condition_value: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    is_hidden: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'achievements',
    timestamps: false
  });

  return Achievement;
};